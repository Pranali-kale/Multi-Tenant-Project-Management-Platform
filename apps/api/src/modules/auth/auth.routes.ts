
import {
  Router,
  type Router as ExpressRouter,
  type Request,
  type Response,
} from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import { randomUUID, randomBytes, createHash } from "node:crypto";
import { prisma } from "../../config/prisma.js";

const router: ExpressRouter = Router();

// -------------------- VALIDATION SCHEMAS --------------------

const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(72),
  organizationName: z.string().min(2).max(100),
});

const loginSchema = z.object({
  email: z.string().email().transform((value) => value.toLowerCase()),
  password: z.string().min(1),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

const forgotPasswordSchema = z.object({
  email: z.string().email().transform((value) => value.toLowerCase()),
});

const resetPasswordSchema = z.object({
  token: z.string().length(64).regex(/^[a-f0-9]+$/i),
  password: z.string().min(8).max(72),
});

// -------------------- TOKEN HELPERS --------------------

function createAccessToken(payload: {
  userId: string;
  organizationId: string;
  role: string;
}) {
  const secret = process.env.JWT_ACCESS_SECRET;

  if (!secret) {
    throw new Error("JWT_ACCESS_SECRET is missing");
  }

  return jwt.sign(payload, secret, { expiresIn: "15m" });
}

function hashRefreshToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function hashPasswordResetToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

// -------------------- EMAIL CONFIGURATION --------------------

function createEmailTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !port || !user || !pass) {
    throw new Error("SMTP configuration is missing in environment variables");
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
  });
}

// -------------------- SESSION HELPER --------------------

async function createTokenSession(
  userId: string,
  organizationId: string,
  role: string,
) {
  const accessToken = createAccessToken({
    userId,
    organizationId,
    role,
  });

  // Opaque refresh token: 64 random bytes.
  const refreshToken = randomBytes(64).toString("hex");

  await prisma.session.create({
    data: {
      userId,
      refreshTokenHash: hashRefreshToken(refreshToken),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  return { accessToken, refreshToken };
}

// -------------------- REGISTER --------------------

router.post("/register", async (req: Request, res: Response) => {
  try {
    const parsed = registerSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(422).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid input",
        },
      });
    }

    const { name, email, password, organizationName } = parsed.data;

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: {
          code: "EMAIL_ALREADY_EXISTS",
          message: "An account with this email already exists",
        },
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { name, email, passwordHash },
      });

      const organization = await tx.organization.create({
        data: {
          name: organizationName,
          slug: `${organizationName
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "")}-${randomUUID().slice(0, 8)}`,
          ownerId: user.id,
        },
      });

      await tx.organizationMember.create({
        data: {
          organizationId: organization.id,
          userId: user.id,
          role: "OWNER",
        },
      });

      return { user, organization };
    });

    const tokens = await createTokenSession(
      result.user.id,
      result.organization.id,
      "OWNER",
    );

    return res.status(201).json({
      success: true,
      data: {
        user: {
          id: result.user.id,
          name: result.user.name,
          email: result.user.email,
        },
        organization: result.organization,
        ...tokens,
      },
    });
  } catch (error) {
    console.error("Registration error:", error);

    return res.status(500).json({
      success: false,
      error: {
        code: "REGISTRATION_FAILED",
        message: "Unable to register user",
      },
    });
  }
});

// -------------------- LOGIN --------------------

router.post("/login", async (req: Request, res: Response) => {
  try {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(422).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Please provide a valid email and password",
        },
      });
    }

    const { email, password } = parsed.data;

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        memberships: {
          include: { organization: true },
        },
      },
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({
        success: false,
        error: {
          code: "INVALID_CREDENTIALS",
          message: "Invalid email or password",
        },
      });
    }

    const membership = user.memberships[0];

    if (!membership) {
      return res.status(403).json({
        success: false,
        error: {
          code: "NO_ORGANIZATION",
          message: "User does not belong to an organization",
        },
      });
    }

    const tokens = await createTokenSession(
      user.id,
      membership.organizationId,
      membership.role,
    );

    return res.status(200).json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
        },
        organization: membership.organization,
        ...tokens,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      error: {
        code: "LOGIN_FAILED",
        message: "Unable to login",
      },
    });
  }
});

// -------------------- REFRESH TOKEN --------------------

router.post("/refresh", async (req: Request, res: Response) => {
  try {
    const parsed = refreshSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: "REFRESH_TOKEN_REQUIRED",
          message: "Please provide a refresh token",
        },
      });
    }

    const { refreshToken } = parsed.data;
    const refreshTokenHash = hashRefreshToken(refreshToken);

    const session = await prisma.session.findUnique({
      where: { refreshTokenHash },
      include: {
        user: {
          include: {
            memberships: {
              include: { organization: true },
            },
          },
        },
      },
    });

    if (
      !session ||
      session.revokedAt ||
      session.expiresAt <= new Date()
    ) {
      return res.status(401).json({
        success: false,
        error: {
          code: "INVALID_REFRESH_TOKEN",
          message: "Refresh token is invalid or expired. Please login again.",
        },
      });
    }

    const membership = session.user.memberships[0];

    if (!membership) {
      return res.status(403).json({
        success: false,
        error: {
          code: "NO_ORGANIZATION",
          message: "User does not belong to an organization",
        },
      });
    }

    const newRefreshToken = randomBytes(64).toString("hex");
    const newRefreshTokenHash = hashRefreshToken(newRefreshToken);

    // Revoke the old session and create a new one atomically.
    const rotated = await prisma.$transaction(async (tx) => {
      const revokeResult = await tx.session.updateMany({
        where: {
          id: session.id,
          revokedAt: null,
          expiresAt: { gt: new Date() },
        },
        data: { revokedAt: new Date() },
      });

      if (revokeResult.count !== 1) {
        return false;
      }

      await tx.session.create({
        data: {
          userId: session.userId,
          refreshTokenHash: newRefreshTokenHash,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      });

      return true;
    });

    if (!rotated) {
      return res.status(401).json({
        success: false,
        error: {
          code: "REFRESH_TOKEN_REUSED",
          message: "Refresh token is no longer valid. Please login again.",
        },
      });
    }

    const accessToken = createAccessToken({
      userId: session.user.id,
      organizationId: membership.organizationId,
      role: membership.role,
    });

    return res.status(200).json({
      success: true,
      data: {
        accessToken,
        refreshToken: newRefreshToken,
      },
    });
  } catch (error) {
    console.error("Refresh token error:", error);

    return res.status(500).json({
      success: false,
      error: {
        code: "REFRESH_FAILED",
        message: "Unable to refresh token",
      },
    });
  }
});

// -------------------- LOGOUT --------------------

router.post("/logout", async (req: Request, res: Response) => {
  try {
    const parsed = refreshSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: "REFRESH_TOKEN_REQUIRED",
          message: "Please provide a refresh token",
        },
      });
    }

    await prisma.session.updateMany({
      where: {
        refreshTokenHash: hashRefreshToken(parsed.data.refreshToken),
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });

    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    console.error("Logout error:", error);

    return res.status(500).json({
      success: false,
      error: {
        code: "LOGOUT_FAILED",
        message: "Unable to logout",
      },
    });
  }
});

// -------------------- FORGOT PASSWORD --------------------

router.post("/forgot-password", async (req: Request, res: Response) => {
  try {
    const parsed = forgotPasswordSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(422).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Please provide a valid email address",
        },
      });
    }

    const { email } = parsed.data;

    const user = await prisma.user.findUnique({
      where: { email },
    });

    // Always return the same response to avoid revealing registered emails.
    if (!user) {
      return res.status(200).json({
        success: true,
        message:
          "If an account exists with this email, a password reset link will be sent.",
      });
    }

    // Generate a secure random token. Store only its SHA-256 hash.
    const resetToken = randomBytes(32).toString("hex");
    const tokenHash = hashPasswordResetToken(resetToken);

    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    // Invalidate previous unused reset tokens for this user.
    await prisma.passwordResetToken.updateMany({
      where: {
        userId: user.id,
        usedAt: null,
      },
      data: {
        usedAt: new Date(),
      },
    });

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    const frontendUrl = process.env.FRONTEND_URL;

    if (!frontendUrl) {
      throw new Error("FRONTEND_URL is missing");
    }

    const resetLink = `${frontendUrl.replace(/\/$/, "")}/reset-password?token=${resetToken}`;

    const transporter = createEmailTransporter();

    try {
      await transporter.sendMail({
        from: process.env.MAIL_FROM || process.env.SMTP_USER,
        to: user.email,
        subject: "Reset Your Password",
        text: `Hello ${user.name},

We received a request to reset your password.

Open this link to reset your password:
${resetLink}

This link will expire in 15 minutes. If you did not request this, you can ignore this email.`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
            <h2>Password Reset Request</h2>
            <p>Hello ${user.name},</p>
            <p>We received a request to reset your password.</p>
            <p>
              <a href="${resetLink}"
                 style="display:inline-block;padding:12px 20px;background:#2563eb;color:#ffffff;text-decoration:none;border-radius:6px;">
                Reset Password
              </a>
            </p>
            <p>This link will expire in 15 minutes.</p>
            <p>If you did not request this, you can ignore this email.</p>
          </div>
        `,
      });
    } catch (emailError) {
      // Remove the token if email delivery fails.
      await prisma.passwordResetToken.deleteMany({
        where: { tokenHash },
      });

      throw emailError;
    }

    return res.status(200).json({
      success: true,
      message:
        "If an account exists with this email, a password reset link will be sent.",
    });
  } catch (error) {
    console.error("Forgot password error:", error);

    return res.status(500).json({
      success: false,
      error: {
        code: "FORGOT_PASSWORD_FAILED",
        message: "Unable to process password reset request",
      },
    });
  }
});

// -------------------- RESET PASSWORD --------------------

router.post("/reset-password", async (req: Request, res: Response) => {
  try {
    const parsed = resetPasswordSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(422).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message:
            parsed.error.issues[0]?.message ?? "Invalid password reset data",
        },
      });
    }

    const { token, password } = parsed.data;

    const tokenHash = hashPasswordResetToken(token);

    const resetRecord = await prisma.passwordResetToken.findFirst({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: {
          gt: new Date(),
        },
      },
    });

    if (!resetRecord) {
      return res.status(400).json({
        success: false,
        error: {
          code: "INVALID_OR_EXPIRED_TOKEN",
          message: "Password reset link is invalid or has expired.",
        },
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    // Consume the token, update the password, and revoke sessions atomically.
    const resetCompleted = await prisma.$transaction(async (tx) => {
      const tokenUpdate = await tx.passwordResetToken.updateMany({
        where: {
          id: resetRecord.id,
          usedAt: null,
          expiresAt: {
            gt: new Date(),
          },
        },
        data: {
          usedAt: new Date(),
        },
      });

      // Prevent the same reset token from being used more than once.
      if (tokenUpdate.count !== 1) {
        return false;
      }

      await tx.user.update({
        where: {
          id: resetRecord.userId,
        },
        data: {
          passwordHash,
        },
      });

      // Invalidate all other password reset tokens for this user.
      await tx.passwordResetToken.updateMany({
        where: {
          userId: resetRecord.userId,
          usedAt: null,
        },
        data: {
          usedAt: new Date(),
        },
      });

      // Log out all active sessions after password reset.
      await tx.session.updateMany({
        where: {
          userId: resetRecord.userId,
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      });

      return true;
    });

    if (!resetCompleted) {
      return res.status(400).json({
        success: false,
        error: {
          code: "INVALID_OR_EXPIRED_TOKEN",
          message: "Password reset link is invalid or has expired.",
        },
      });
    }

    return res.status(200).json({
      success: true,
      message: "Password has been reset successfully. Please login again.",
    });
  } catch (error) {
    console.error("Reset password error:", error);

    return res.status(500).json({
      success: false,
      error: {
        code: "RESET_PASSWORD_FAILED",
        message: "Unable to reset password",
      },
    });
  }
});

export default router;



