
import {
  Router,
  type Router as ExpressRouter,
  type Response,
} from "express";
import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import {
  authenticate,
  type AuthenticatedRequest,
} from "../../middleware/authenticate.js";

const router: ExpressRouter = Router();

router.use(authenticate);

const projectSchema = z.object({
  name: z.string().min(2).max(150),
  description: z.string().max(2000).optional(),
});

function getUser(req: AuthenticatedRequest, res: Response) {
  if (!req.user) {
    res.status(401).json({
      success: false,
      error: { code: "UNAUTHORIZED", message: "Login required" },
    });
    return null;
  }

  return req.user;
}

// GET /api/v1/projects
router.get("/", async (req, res) => {
  const user = getUser(req as AuthenticatedRequest, res);
  if (!user) return;

  try {
    const where = {
      organizationId: user.organizationId,
      ...(user.role === "PROJECT_MANAGER"
        ? { members: { some: { userId: user.userId } } }
        : user.role === "TEAM_MEMBER"
          ? {
              tasks: {
                some: {
                  assignees: { some: { userId: user.userId } },
                },
              },
            }
          : {}),
    };

    const projects = await prisma.project.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    return res.json({ success: true, data: projects });
  } catch (error) {
    console.error("List projects error:", error);
    return res.status(500).json({
      success: false,
      error: { code: "INTERNAL_ERROR", message: "Unable to fetch projects" },
    });
  }
});

// POST /api/v1/projects
router.post("/", async (req, res) => {
  const user = getUser(req as AuthenticatedRequest, res);
  if (!user) return;

  if (user.role !== "OWNER") {
    return res.status(403).json({
      success: false,
      error: { code: "FORBIDDEN", message: "Only organization owners can create projects" },
    });
  }

  const parsed = projectSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(422).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Invalid project data",
      },
    });
  }

  try {
    const project = await prisma.project.create({
      data: {
        ...parsed.data,
        organizationId: user.organizationId,
        createdById: user.userId,
      },
    });

    await prisma.activityLog.create({
      data: {
        organizationId: user.organizationId,
        actorId: user.userId,
        action: "PROJECT_CREATED",
        entityType: "PROJECT",
        entityId: project.id,
      },
    });

    return res.status(201).json({ success: true, data: project });
  } catch (error) {
    console.error("Create project error:", error);
    return res.status(500).json({
      success: false,
      error: { code: "INTERNAL_ERROR", message: "Unable to create project" },
    });
  }
});

export default router;
