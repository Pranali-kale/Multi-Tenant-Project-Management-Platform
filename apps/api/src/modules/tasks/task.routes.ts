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

const createTaskSchema = z.object({
  projectId: z.string().uuid(),
  title: z.string().min(2).max(200),
  description: z.string().max(5000).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  dueDate: z.string().datetime().optional(),
  assigneeIds: z.array(z.string().uuid()).max(50).optional(),
});

const updateTaskSchema = z.object({
  version: z.number().int().positive(),
  title: z.string().min(2).max(200).optional(),
  description: z.string().max(5000).nullable().optional(),
  status: z.enum([
    "TODO",
    "IN_PROGRESS",
    "IN_REVIEW",
    "COMPLETED",
    "CANCELLED",
  ]).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  dueDate: z.string().datetime().nullable().optional(),
}).refine(
  (data) => Object.keys(data).some((key) => key !== "version"),
  "At least one field must be updated",
);

function getUser(req: AuthenticatedRequest, res: Response) {
  if (!req.user) {
    res.status(401).json({
      success: false,
      error: {
        code: "UNAUTHORIZED",
        message: "Login required",
      },
    });
    return null;
  }

  return req.user;
}

async function canAccessProject(
  projectId: string,
  organizationId: string,
  userId: string,
  role: string,
) {
  if (role === "OWNER" || role === "AUDITOR") {
    return true;
  }

  if (role === "PROJECT_MANAGER") {
    const membership = await prisma.projectMember.findFirst({
      where: {
        projectId,
        organizationId,
        userId,
      },
    });

    return Boolean(membership);
  }

  return false;
}

// GET /api/v1/tasks
router.get("/", async (req, res) => {
  const user = getUser(req as AuthenticatedRequest, res);
  if (!user) return;

  try {
    const tasks = await prisma.task.findMany({
      where: {
        organizationId: user.organizationId,
        ...(user.role === "TEAM_MEMBER"
          ? {
              assignees: {
                some: {
                  userId: user.userId,
                },
              },
            }
          : user.role === "PROJECT_MANAGER"
            ? {
                project: {
                  members: {
                    some: {
                      userId: user.userId,
                    },
                  },
                },
              }
            : {}),
      },
      include: {
        assignees: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.json({
      success: true,
      data: tasks,
    });
  } catch (error) {
    console.error("List tasks error:", error);

    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Unable to fetch tasks",
      },
    });
  }
});

// GET /api/v1/tasks/:id
router.get("/:id", async (req, res) => {
  const user = getUser(req as AuthenticatedRequest, res);
  if (!user) return;

  try {
    const task = await prisma.task.findFirst({
      where: {
        id: req.params.id,
        organizationId: user.organizationId,
      },
      include: {
        assignees: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        error: {
          code: "TASK_NOT_FOUND",
          message: "Task not found",
        },
      });
    }

    const isAssigned = task.assignees.some(
      (assignee) => assignee.userId === user.userId,
    );

    const projectAllowed = await canAccessProject(
      task.projectId,
      user.organizationId,
      user.userId,
      user.role,
    );

    const hasAccess =
      user.role === "OWNER" ||
      user.role === "AUDITOR" ||
      (user.role === "PROJECT_MANAGER" && projectAllowed) ||
      (user.role === "TEAM_MEMBER" && isAssigned);

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        error: {
          code: "FORBIDDEN",
          message: "You cannot access this task",
        },
      });
    }

    return res.json({
      success: true,
      data: task,
    });
  } catch (error) {
    console.error("Get task details error:", error);

    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Unable to fetch task details",
      },
    });
  }
});

// POST /api/v1/tasks
router.post("/", async (req, res) => {
  const user = getUser(req as AuthenticatedRequest, res);
  if (!user) return;

  // RBAC: Auditor and Team Member cannot create tasks
  if (user.role === "AUDITOR" || user.role === "TEAM_MEMBER") {
    return res.status(403).json({
      success: false,
      error: {
        code: "FORBIDDEN",
        message: "You do not have permission to create tasks",
      },
    });
  }

  const parsed = createTaskSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(422).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Invalid task data",
      },
    });
  }

  const {
    projectId,
    title,
    description,
    priority,
    dueDate,
    assigneeIds = [],
  } = parsed.data;

  try {
    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        organizationId: user.organizationId,
      },
      select: {
        id: true,
      },
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        error: {
          code: "PROJECT_NOT_FOUND",
          message: "Project not found",
        },
      });
    }

    const allowed = await canAccessProject(
      projectId,
      user.organizationId,
      user.userId,
      user.role,
    );

    if (!allowed) {
      return res.status(403).json({
        success: false,
        error: {
          code: "FORBIDDEN",
          message: "You cannot create tasks in this project",
        },
      });
    }

    const uniqueAssigneeIds = [...new Set(assigneeIds)];

    const validMembers = await prisma.organizationMember.findMany({
      where: {
        organizationId: user.organizationId,
        userId: {
          in: uniqueAssigneeIds,
        },
      },
      select: {
        userId: true,
      },
    });

    if (validMembers.length !== uniqueAssigneeIds.length) {
      return res.status(422).json({
        success: false,
        error: {
          code: "INVALID_ASSIGNEE",
          message: "Every assignee must belong to this organization",
        },
      });
    }

    const task = await prisma.$transaction(async (tx) => {
      const created = await tx.task.create({
        data: {
          organizationId: user.organizationId,
          projectId,
          title,
          description,
          priority: priority ?? "MEDIUM",
          dueDate: dueDate ? new Date(dueDate) : undefined,
          assignees: {
            create: uniqueAssigneeIds.map((userId) => ({
              userId,
            })),
          },
        },
        include: {
          assignees: true,
        },
      });

      await tx.activityLog.create({
        data: {
          organizationId: user.organizationId,
          actorId: user.userId,
          action: "TASK_CREATED",
          entityType: "TASK",
          entityId: created.id,
        },
      });

      return created;
    });

    return res.status(201).json({
      success: true,
      data: task,
    });
  } catch (error) {
    console.error("Create task error:", error);

    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Unable to create task",
      },
    });
  }
});

// PATCH /api/v1/tasks/:id
router.patch("/:id", async (req, res) => {
  const user = getUser(req as AuthenticatedRequest, res);
  if (!user) return;

  const parsed = updateTaskSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(422).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Invalid task update",
      },
    });
  }

  try {
    const task = await prisma.task.findFirst({
      where: {
        id: req.params.id,
        organizationId: user.organizationId,
      },
      include: {
        assignees: true,
      },
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        error: {
          code: "TASK_NOT_FOUND",
          message: "Task not found",
        },
      });
    }

    const isAssigned = task.assignees.some(
      (assignee) => assignee.userId === user.userId,
    );

    const projectAllowed = await canAccessProject(
      task.projectId,
      user.organizationId,
      user.userId,
      user.role,
    );

    if (
      user.role === "AUDITOR" ||
      (user.role !== "TEAM_MEMBER" && !projectAllowed) ||
      (user.role === "TEAM_MEMBER" && !isAssigned)
    ) {
      return res.status(403).json({
        success: false,
        error: {
          code: "FORBIDDEN",
          message: "You cannot update this task",
        },
      });
    }

    if (
      user.role === "TEAM_MEMBER" &&
      Object.keys(parsed.data).some(
        (key) => !["version", "status"].includes(key),
      )
    ) {
      return res.status(403).json({
        success: false,
        error: {
          code: "FORBIDDEN",
          message: "Team members can only update task status",
        },
      });
    }

    const {
      version,
      dueDate,
      ...fields
    } = parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.task.updateMany({
        where: {
          id: task.id,
          organizationId: user.organizationId,
          version,
        },
        data: {
          ...fields,
          ...(dueDate !== undefined
            ? {
                dueDate: dueDate === null ? null : new Date(dueDate),
              }
            : {}),
          version: {
            increment: 1,
          },
        },
      });

      if (updated.count === 0) {
        return null;
      }

      const updatedTask = await tx.task.findFirst({
        where: {
          id: task.id,
          organizationId: user.organizationId,
        },
      });

      await tx.activityLog.create({
        data: {
          organizationId: user.organizationId,
          actorId: user.userId,
          action: "TASK_UPDATED",
          entityType: "TASK",
          entityId: task.id,
          metadata: {
            previousVersion: version,
            newVersion: version + 1,
            changes: fields,
          },
        },
      });

      return updatedTask;
    });

    if (!result) {
      return res.status(409).json({
        success: false,
        error: {
          code: "VERSION_CONFLICT",
          message: "Task was updated by someone else. Refresh and try again.",
        },
      });
    }

    return res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Update task error:", error);

    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Unable to update task",
      },
    });
  }
});

// DELETE /api/v1/tasks/:id
router.delete("/:id", async (req, res) => {
  const user = getUser(req as AuthenticatedRequest, res);
  if (!user) return;

  try {
    const task = await prisma.task.findFirst({
      where: {
        id: req.params.id,
        organizationId: user.organizationId,
      },
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        error: {
          code: "TASK_NOT_FOUND",
          message: "Task not found",
        },
      });
    }

    if (user.role === "AUDITOR" || user.role === "TEAM_MEMBER") {
      return res.status(403).json({
        success: false,
        error: {
          code: "FORBIDDEN",
          message: "You cannot delete this task",
        },
      });
    }

    const allowed = await canAccessProject(
      task.projectId,
      user.organizationId,
      user.userId,
      user.role,
    );

    if (!allowed) {
      return res.status(403).json({
        success: false,
        error: {
          code: "FORBIDDEN",
          message: "You cannot delete this task",
        },
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.activityLog.create({
        data: {
          organizationId: user.organizationId,
          actorId: user.userId,
          action: "TASK_DELETED",
          entityType: "TASK",
          entityId: task.id,
        },
      });

      await tx.task.delete({
        where: {
          id_organizationId: {
            id: task.id,
            organizationId: user.organizationId,
          },
        },
      });
    });

    return res.json({
      success: true,
      message: "Task deleted successfully",
    });
  } catch (error) {
    console.error("Delete task error:", error);

    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Unable to delete task",
      },
    });
  }
});

const assignmentSchema = z.object({
  userId: z.string().uuid(),
});

// POST /api/v1/tasks/:id/assignees
router.post("/:id/assignees", async (req, res) => {
  const user = getUser(req as AuthenticatedRequest, res);
  if (!user) return;

  const parsed = assignmentSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(422).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Valid userId is required",
      },
    });
  }

  try {
    const task = await prisma.task.findFirst({
      where: {
        id: req.params.id,
        organizationId: user.organizationId,
      },
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        error: {
          code: "TASK_NOT_FOUND",
          message: "Task not found",
        },
      });
    }

    if (user.role !== "OWNER" && user.role !== "PROJECT_MANAGER") {
      return res.status(403).json({
        success: false,
        error: {
          code: "FORBIDDEN",
          message: "You cannot assign users to tasks",
        },
      });
    }

    const allowed = await canAccessProject(
      task.projectId,
      user.organizationId,
      user.userId,
      user.role,
    );

    if (!allowed) {
      return res.status(403).json({
        success: false,
        error: {
          code: "FORBIDDEN",
          message: "You cannot manage this project's tasks",
        },
      });
    }

    const member = await prisma.organizationMember.findFirst({
      where: {
        organizationId: user.organizationId,
        userId: parsed.data.userId,
      },
    });

    if (!member) {
      return res.status(422).json({
        success: false,
        error: {
          code: "INVALID_ASSIGNEE",
          message: "User is not a member of this organization",
        },
      });
    }

    const existing = await prisma.taskAssignee.findFirst({
      where: {
        taskId: task.id,
        userId: parsed.data.userId,
      },
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        error: {
          code: "ALREADY_ASSIGNED",
          message: "User is already assigned to this task",
        },
      });
    }

    const assignment = await prisma.$transaction(async (tx) => {
      const created = await tx.taskAssignee.create({
        data: {
          taskId: task.id,
          userId: parsed.data.userId,
        },
      });

      await tx.activityLog.create({
        data: {
          organizationId: user.organizationId,
          actorId: user.userId,
          action: "TASK_ASSIGNEE_ADDED",
          entityType: "TASK",
          entityId: task.id,
          metadata: {
            assignedUserId: parsed.data.userId,
          },
        },
      });

      return created;
    });

    return res.status(201).json({
      success: true,
      data: assignment,
    });
  } catch (error) {
    console.error("Assign task error:", error);

    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Unable to assign user",
      },
    });
  }
});

// DELETE /api/v1/tasks/:id/assignees/:userId
router.delete("/:id/assignees/:userId", async (req, res) => {
  const user = getUser(req as AuthenticatedRequest, res);
  if (!user) return;

  try {
    const task = await prisma.task.findFirst({
      where: {
        id: req.params.id,
        organizationId: user.organizationId,
      },
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        error: {
          code: "TASK_NOT_FOUND",
          message: "Task not found",
        },
      });
    }

    if (user.role !== "OWNER" && user.role !== "PROJECT_MANAGER") {
      return res.status(403).json({
        success: false,
        error: {
          code: "FORBIDDEN",
          message: "You cannot unassign users from tasks",
        },
      });
    }

    const allowed = await canAccessProject(
      task.projectId,
      user.organizationId,
      user.userId,
      user.role,
    );

    if (!allowed) {
      return res.status(403).json({
        success: false,
        error: {
          code: "FORBIDDEN",
          message: "You cannot manage this project's tasks",
        },
      });
    }

    const assignment = await prisma.taskAssignee.findFirst({
      where: {
        taskId: task.id,
        userId: req.params.userId,
      },
    });

    if (!assignment) {
      return res.status(404).json({
        success: false,
        error: {
          code: "ASSIGNMENT_NOT_FOUND",
          message: "User is not assigned to this task",
        },
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.taskAssignee.delete({
        where: {
          id: assignment.id,
        },
      });

      await tx.activityLog.create({
        data: {
          organizationId: user.organizationId,
          actorId: user.userId,
          action: "TASK_ASSIGNEE_REMOVED",
          entityType: "TASK",
          entityId: task.id,
          metadata: {
            removedUserId: req.params.userId,
          },
        },
      });
    });

    return res.json({
      success: true,
      message: "User unassigned successfully",
    });
  } catch (error) {
    console.error("Unassign task error:", error);

    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Unable to unassign user",
      },
    });
  }
});

export default router;