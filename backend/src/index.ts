import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createServer } from "http";
import SocketServer from "./websocket/socketServer";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

import userRoutes from "./routes/userRoutes";
import vendorRoutes from "./routes/vendorRoutes";
app.use("/api/users", userRoutes);
app.use("/api/vendors", vendorRoutes);

app.get("/", (req, res) => {
  res.send("Backend with DynamoDB and WebSocket is running 🚀");
});

const PORT = process.env.PORT || 5000;
const httpServer = createServer(app);

// Initialize WebSocket server
const socketServer = new SocketServer(httpServer);

httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`WebSocket server initialized`);
});
