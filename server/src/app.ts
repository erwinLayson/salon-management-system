import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { allowedOrigins } from "./config/database.ts";
import {
    errorHandler,
    notFoundHandler,
} from "./middleware/errorMiddleware.ts";
import apiRouter from "./route/index.ts";

export function createApp(): Express {
    const app = express();

    app.use(helmet());
    app.use(
        cors({
            origin(origin, callback) {
                if (!origin || allowedOrigins.includes(origin)) {
                    callback(null, true);
                    return;
                }
                callback(new Error(`Origin ${origin} not allowed by CORS`));
            },
            credentials: true,
        }),
    );
    app.use(express.json({ limit: "1mb" }));
    app.use(cookieParser());

    app.use("/api", apiRouter);

    app.use(notFoundHandler);
    app.use(errorHandler);

    return app;
}
