import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8787",
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on("error", (_error, _request, response) => {
            if (!response || response.headersSent) return;

            response.writeHead(502, {
              "Content-Type": "application/json",
            });
            response.end(
              JSON.stringify({
                error:
                  "Backend API is not running on http://127.0.0.1:8787. Stop the current dev server and restart with npm run dev, or run npm run api in a second terminal.",
              }),
            );
          });
        },
      },
    },
  },
});
