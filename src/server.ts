import express, { Express, Request, Response, NextFunction } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import pinoHttp from "pino-http";
import pino from "pino";
import { prisma } from "./prisma";
import authRouter from "./modules/auth/auth.router";
import patientsRouter from "./modules/patients/patients.router";
import checkinsRouter from "./modules/checkins/checkins.router";
import careplansRouter from "./modules/careplans/careplans.router";
import conversationsRouter from "./modules/messaging/conversations.router";
import messagesRouter from "./modules/messaging/messages.router";

const logger = pino();
const app: Express = express();

// Global Middleware
app.use(helmet());
app.use(
  cors({
    origin: process.env.WEB_BASE_URL ?? "http://localhost:3000",
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());
app.use(pinoHttp({ logger }));

// API Version Prefix
const v1Router = express.Router();

// Mount modules
v1Router.use("/auth", authRouter);
v1Router.use("/patients", patientsRouter);
v1Router.use("/checkins", checkinsRouter);
v1Router.use("/careplans", careplansRouter);
v1Router.use("/conversations", conversationsRouter);
v1Router.use("/messages", messagesRouter);

// Health check
v1Router.get("/health", (req: Request, res: Response) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api/v1", v1Router);

// Global Error Handler
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  logger.error(err);
  const status = err.status || 500;
  res.status(status).json({
    statusCode: status,
    message: err.message || "Internal Server Error",
  });
});

const port = Number(process.env.PORT || process.env.API_PORT || 3001);

app.listen(port, () => {
  logger.info(`CENTERED Express API listening on :${port}`);
});

export { app, prisma };
