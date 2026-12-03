import 'dotenv/config';
import joi from 'joi';

interface EnvVars {
  PORT: number;
  DATABASE_URL: string;
  NATS_SERVERS: string;
}

//Validador de esquema
const envsSchema = joi
  .object<EnvVars>({
    PORT: joi.number().integer().min(1).max(65535).required(),
    DATABASE_URL: joi.string().required(),
    NATS_SERVERS: joi.string().required(),
  })
  .unknown(true);

const result = envsSchema.validate(process.env, { abortEarly: false });
if (result.error) {
  throw new Error(`Config validation error: ${result.error.message}`);
}

const envVars = result.value;

export const envs = {
  port: envVars.PORT,
  databaseUrl: envVars.DATABASE_URL,
  // split(',')  -> convierte el string en arreglo usando la coma como separador
  // map(trim)   -> quita espacios alrededor de cada URL ("a, b" -> ["a", "b"])
  // filter(...) -> descarta elementos vacíos (por ejemplo, una coma al final)
  natsServers: envVars.NATS_SERVERS.split(',')
    .map((server) => server.trim())
    .filter((server) => server.length > 0),
} as const;
