import express, { Application, Request, Response } from "express";
import cors from "cors";
import config from "./app/config";
import router from "./app/routes";
import { notFound } from "./app/middlewares/notFound";
import globalErrorHandler from "./app/middlewares/globalErrorHandler";

const app: Application = express();

// ─── Middleware ───────────────────────────────────────────────────
app.use(
  cors({
    origin: config.frontend_url,
    credentials: true,
  }),
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// ─── Health Check ─────────────────────────────────────────────────
app.get("/", (req: Request, res: Response) => {
  res.json({
    success: true,
    message: "🏠 Basha Vara API is running!",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
  });
});

app.get("/health", (req: Request, res: Response) => {
  res.json({ status: "ok", uptime: process.uptime() });
});

// ─── API Routes ───────────────────────────────────────────────────
app.use("/api/v1", router);

// ─── Error Handling ───────────────────────────────────────────────
app.use(notFound);
app.use(globalErrorHandler);

export default app;
