import session from "express-session";
import MySQLStoreFactory from "express-mysql-session";
import { env } from "../../config/environment.js";

const MySQLStore = MySQLStoreFactory(session);

export const sessionMiddleware = session({
  name: "redspider_manager_session",
  secret: env.sessionSecret || "",
  store: new MySQLStore({
    host: env.databaseHost,
    port: env.databasePort,
    user: env.databaseUser,
    password: env.databasePassword,
    database: env.databaseName,
    clearExpired: true,
    checkExpirationInterval: 15 * 60 * 1000,
    expiration: 8 * 60 * 60 * 1000,
  }),
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: env.nodeEnv === "production",
    sameSite: "lax",
    maxAge: 8 * 60 * 60 * 1000,
  },
});