import express from "express";
import cors from "cors";
import { connectMongo } from "./db/mongo.js";
import { ensureQdrantCollections } from "./db/qdrant-collections.js";
import uploadRoutes from "./routes/upload.routes.js";
import chatRoutes from "./routes/chat.routes.js";
import plansRoutes from "./routes/plans.routes.js";
import conversationsRoutes from "./routes/conversations.routes.js";
import githubRoutes from "./routes/github.routes.js";

const app = express();
const port = process.env.PORT || 8000;

app.use(cors());
app.use(express.json());

app.get("/health", (_, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/api/v1", uploadRoutes);
app.use("/api/v1", chatRoutes);
app.use("/api/v1", plansRoutes);
app.use("/api/v1", conversationsRoutes);
app.use("/api/v1", githubRoutes);

async function start() {
  await connectMongo();
  await ensureQdrantCollections();

  app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });
}

start().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
