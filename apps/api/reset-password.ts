import bcrypt from "bcryptjs";
import { prisma } from "./apps/api/src/config/prisma.js";

async function main() {
  const email = "pranali.test.20261203150030@example.com";
  const newPassword = "Test@12345";

  const user = await prisma.user.findUnique({
    where: { email }
  });

  if (!user) {
    throw new Error("Test user not found");
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

  await prisma.user.update({
    where: { email },
    data: { passwordHash }
  });

  console.log("Password reset successful!");
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
