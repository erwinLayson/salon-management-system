import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), "VITE_");
    const serverUrl = (env.VITE_SERVER_URL || "")
        .trim()
        .replace(/\/+$/, "")
        .replace(/\/api$/, "");

    return {
        plugins: [react(), tailwindcss()],
        server: {
            proxy: {
                "/api": {
                    target: serverUrl || "http://localhost:7000",
                    changeOrigin: true,
                },
            },
        },
    };
});
