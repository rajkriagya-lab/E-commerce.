import "dotenv/config";
import http from "node:http";
import app from "./app.js";
import { env } from "./config/env.js";
import connectCloudinary from "./config/cloudinary.js";

export function startServer() {
  connectCloudinary();
  const server = http.createServer(app);
  server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
      console.error(`Port ${env.port} is already in use. Stop the existing process or set PORT in backend/.env.`);
      process.exitCode = 1;
      return;
    }
    console.error("Backend server failed to start:", error);
    process.exitCode = 1;
  });
  server.listen(env.port, () => console.log(`E-commers backend listening on port ${env.port}`));
  return server;
}

export default startServer;
