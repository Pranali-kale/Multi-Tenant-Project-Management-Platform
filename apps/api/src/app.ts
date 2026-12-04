
import express, { type Express } from "express";
import cors from "cors";
import helmet from "helmet";
import authRoutes from "./modules/auth/auth.routes.js";
import { authenticate, type AuthenticatedRequest } from "./middleware/authenticate.js";
import projectRoutes from "./modules/projects/project.routes.js";
import taskRoutes from "./modules/tasks/task.routes.js";
import auditRoutes from "./modules/audit/audit.routes.js";
import analyticsRoutes from "./modules/analytics/analytics.routes.js";
const app: Express = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Multi-Tenant API is running",
  });
});

app.use("/api/v1/auth", authRoutes);

app.get("/api/v1/auth/me", authenticate, (req, res) => {
  const authenticatedReq = req as AuthenticatedRequest;

  res.status(200).json({
    success: true,
    data: authenticatedReq.user,
  });
});

app.use("/api/v1/projects", projectRoutes);
app.use("/api/v1/tasks", taskRoutes);
app.use("/api/v1/audit-logs", auditRoutes);
app.use("/api/v1/analytics", analyticsRoutes);
export default app;
