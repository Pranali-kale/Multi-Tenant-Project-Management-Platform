
import {
  Router,
  type Router as ExpressRouter,
} from "express";

import { prisma } from "../../config/prisma.js";
import {
  authenticate,
  type AuthenticatedRequest,
} from "../../middleware/authenticate.js";

const router: ExpressRouter = Router();

router.use(authenticate);

router.get("/", async (req, res) => {
  const user = (req as AuthenticatedRequest).user;

  if (!user) {
    return res.status(401).json({
      success: false,
      message: "Login required",
    });
  }

  if (user.role !== "OWNER" && user.role !== "AUDITOR") {
    return res.status(403).json({
      success: false,
      message: "Access denied",
    });
  }

  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 20)
    );

    const where = {
      organizationId: user.organizationId,
      ...(req.query.action
        ? { action: String(req.query.action) }
        : {}),
      ...(req.query.entityType
        ? { entityType: String(req.query.entityType) }
        : {}),
    };

    const [logs, total] = await Promise.all([
      prisma.activityLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),

      prisma.activityLog.count({ where }),
    ]);

    return res.json({
      success: true,
      data: logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Audit logs error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch audit logs",
    });
  }
});

export default router;
