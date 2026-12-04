import bcrypt from "bcryptjs";
import { prisma } from "./apps/api/src/config/prisma.js";

const email = "pranali.test.20261203150030@example.com";
const newPassword = "Test@12345";

const passwordHash = await bcrypt.hash(newPassword, 12);

const user = await prisma.user.update({
  where: { email },
  data: { passwordHash },
});

console.log("Password reset successful for:", user.email);

await prisma.$disconnect();
