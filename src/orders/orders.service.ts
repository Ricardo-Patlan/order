import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { PrismaService } from '../prisma/prisma.service';
import {
  ChangeOrderStatusDto,
  CreateOrderDto,
  FindOrderDto,
  OrderPaginationDto,
  PaidOrderDto,
} from './dto';
import { NATS_SERVICE } from '../config/services';
import { OrderWithBooks } from './interfaces/order-with-books.interface';
import { PaymentSession } from './interfaces/payment-session.interface';

interface Book {
  id: number;
  title: string;
  price: number;
}

const orderInclude = {
  orderItems: {
    select: {
      bookId: true,
      title: true,
      price: true,
      quantity: true,
    },
  },
  orderReceipts: {
    select: {
      receiptUrl: true,
    },
  },
};

@Injectable()
export class OrdersService {
  constructor(
    private prisma: PrismaService,
    @Inject(NATS_SERVICE) private readonly client: ClientProxy,
  ) {}
  private readonly logger = new Logger('OrdersService');

  async create(createOrderDto: CreateOrderDto) {
    const { items, ...orderData } = createOrderDto;
    try {
      const bookIds = items.map((item) => item.bookId);

      const books = await firstValueFrom(
        this.client.send<Book[]>({ cmd: 'validateBooks' }, bookIds),
      );

      const booksById = new Map(books.map((book) => [book.id, book] as const));

      const getBook = (bookId: number): Book => {
        const book = booksById.get(bookId);
        if (!book) {
          throw new RpcException({
            status: HttpStatus.BAD_REQUEST,
            message: `Book ${bookId} not found`,
          });
        }
        return book;
      };

      const totalAmount = items.reduce(
        (acc, item) => acc + getBook(item.bookId).price * item.quantity,
        0,
      );

      const totalItems = items.reduce((acc, item) => acc + item.quantity, 0);

      return await this.prisma.order.create({
        data: {
          ...orderData,
          totalAmount,
          totalItems,
          orderItems: {
            createMany: {
              data: items.map((item) => ({
                bookId: item.bookId,
                title: getBook(item.bookId).title,
                price: getBook(item.bookId).price,
                quantity: item.quantity,
              })),
            },
          },
        },
        include: orderInclude,
      });
    } catch (error) {
      this.logger.error(error);

      if (error instanceof RpcException) {
        throw error;
      }
      if (typeof error === 'object' && error !== null) {
        throw new RpcException(error);
      }

      throw new RpcException({
        status: HttpStatus.BAD_REQUEST,
        message: 'Check logs',
      });
    }
  }

  async findAll(orderPaginationDto: OrderPaginationDto) {
    const { page, limit, status, userId } = orderPaginationDto;
    const where = { status, userId };

    const total = await this.prisma.order.count({ where });

    return {
      data: await this.prisma.order.findMany({
        skip: (page - 1) * limit,
        take: limit,
        where,
        include: orderInclude,
        orderBy: { createdAt: 'desc' },
      }),
      meta: {
        total,
        page,
        lastPage: Math.ceil(total / limit),
      },
    };
  }

  async findOne(findOrderDto: FindOrderDto) {
    const { id, userId } = findOrderDto;
    const order = await this.prisma.order.findFirst({
      where: { id, userId },
      include: orderInclude,
    });

    if (!order) {
      throw new RpcException({
        status: HttpStatus.NOT_FOUND,
        message: `Order with id ${id} not found`,
      });
    }

    return order;
  }

  async retryPayment(findOrderDto: FindOrderDto) {
    const order = await this.findOne(findOrderDto);
    if (order.paid || order.status !== 'PENDING') {
      throw new RpcException({
        status: HttpStatus.BAD_REQUEST,
        message: `Order ${order.id} can not be paid`,
      });
    }
    const paymentSession = await this.createPaymentSession(order);
    return { order, paymentSession };
  }

  async changeStatus(changeOrderStatusDto: ChangeOrderStatusDto) {
    const { id, status } = changeOrderStatusDto;

    const order = await this.findOne({ id });
    if (order.status === status) {
      return order;
    }

    return this.prisma.order.update({
      where: { id },
      data: { status: status },
      include: orderInclude,
    });
  }

  async createPaymentSession(order: OrderWithBooks): Promise<PaymentSession> {
    const paymentSession = await firstValueFrom(
      this.client.send<PaymentSession>('create.payment.session', {
        orderId: order.id,
        currency: 'mxn',
        items: order.orderItems.map((item) => ({
          name: item.title,
          price: item.price,
          quantity: item.quantity,
        })),
      }),
    );
    return paymentSession;
  }

  async paidOrder(paidOrderDto: PaidOrderDto) {
    await this.prisma.order.update({
      where: { id: paidOrderDto.orderId },
      data: {
        status: 'PAID',
        paid: true,
        paidAt: new Date(),
        stripeChargeId: paidOrderDto.stripePaymentId,
        orderReceipts: {
          create: {
            receiptUrl: paidOrderDto.receiptUrl,
          },
        },
      },
    });
  }
}
