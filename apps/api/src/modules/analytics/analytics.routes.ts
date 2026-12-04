import {
  Router,
  type Router as ExpressRouter,
} from "express";
import { prisma } from "../../config/prisma.js";
import { authenticate, type AuthenticatedRequest } from "../../middleware/authenticate.js";

const router: ExpressRouter = Router();

router.use(authenticate);

router.get("/overview", async (req, res) => {
  const user = (req as AuthenticatedRequest).user;

  if (!user) {
    return res.status(401).json({ success: false, message: "Login required" });
  }

  if (user.role !== "OWNER" && user.role !== "AUDITOR") {
    return res.status(403).json({ success: false, message: "Access denied" });
  }

  try {
    const organizationId = user.organizationId;

    const [projects, tasks, members, taskStatuses] = await Promise.all([
      prisma.project.count({ where: { organizationId } }),
      prisma.task.count({ where: { organizationId } }),
      prisma.organizationMember.count({ where: { organizationId } }),
      prisma.task.groupBy({
        by: ["status"],
        where: { organizationId },
        _count: { status: true },
      }),
    ]);

    return res.json({
      success: true,
      data: {
        totalProjects: projects,
        totalTasks: tasks,
        totalMembers: members,
        tasksByStatus: taskStatuses.map((item) => ({
          status: item.status,
          count: item._count.status,
        })),
      },
    });
  } catch (error) {
    console.error("Analytics error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch analytics",
    });
  }
});

export default router;