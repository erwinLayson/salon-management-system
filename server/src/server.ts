import { createApp } from "./app.ts";
import {
    closeDatabasePool,
    env,
    testDatabaseConnection,
} from "./config/database.ts";

async function startServer(): Promise<void> {
    await testDatabaseConnection();
    const app = createApp();

    const server = app.listen(env.PORT, () => {
        console.log(
            `SalonEase API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`,
        );
    });

    const shutdown = (signal: string) => {
        console.log(`Received ${signal}, shutting down server...`);
        server.close(async () => {
            await closeDatabasePool();
            process.exit(0);
        });
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
}

startServer().catch((error: unknown) => {
    console.error("Failed to start server:", error);
    process.exit(1);
});
