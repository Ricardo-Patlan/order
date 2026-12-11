import { OrderStatus } from '../../generated/prisma/enums';

export interface OrderWithBooks {
  orderItems: {
    bookId: number;
    title: string;
    quantity: number;
    price: number;
  }[];
  id: string;
  totalAmount: number;
  totalItems: number;
  userId: string;
  userEmail: string;
  shippingAddress: string;
  notes: string | null;
  status: OrderStatus;
  paid: boolean;
  paidAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
