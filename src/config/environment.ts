import dotenv from "dotenv";

dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || "development",
  databaseHost: process.env.DB_HOST,
  databasePort: Number(process.env.DB_PORT) || 3306,
  databaseUser: process.env.DB_USER,
  databasePassword: process.env.DB_PASSWORD,
  databaseName: process.env.DB_NAME,
  apiSecret: process.env.API_SECRET,
  vapiWebhookSecret: process.env.VAPI_WEBHOOK_SECRET,
  sessionSecret: process.env.SESSION_SECRET,
};