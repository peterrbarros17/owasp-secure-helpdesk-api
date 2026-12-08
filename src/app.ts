import express, { type Express } from "express";
import { healthRouter } from "./routes/health";

export function createApp(): Express {
  const app = express();

  // Do not advertise the framework.
  app.disable("x-powered-by");

  // Body parsers are added when a route actually needs a request body.
  app.use("/health", healthRouter);

  return app;
}
