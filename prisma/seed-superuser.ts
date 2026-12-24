import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "better-auth/crypto";

const EMAIL = (process.env.SUPERUSER_EMAIL ?? "admin@workplace.com").toLowerCase();
const PASSWORD = process.env.SUPERUSER_PASSWORD;
const FULL_NAME = "Platform Admin";

const prisma = new PrismaClient({
  datasources: {
    db: { url: process.env.DIRECT_URL || process.env.DATABASE_URL },
  },
});

async function main() {
  if (!PASSWORD || PASSWORD.length < 8) {
    throw new Error("Set SUPERUSER_PASSWORD to at least 8 characters.");
  }

  const password = await hashPassword(PASSWORD);

  await prisma.$transaction(async (tx) => {
    const user = await tx.user.upsert({
      where: { email: EMAIL },
      create: {
        id: randomUUID(),
        email: EMAIL,
        fullName: FULL_NAME,
        isSuperuser: true,
        emailVerified: true,
      },
      update: { isSuperuser: true, emailVerified: true, fullName: FULL_NAME },
    });

    // An existing password is left unchanged.
    const account = await tx.account.findFirst({
      where: { userId: user.id, providerId: "credential" },
    });
    if (!account) {
      await tx.account.create({
        data: {
          id: randomUUID(),
          accountId: user.id,
          providerId: "credential",
          userId: user.id,
          password,
        },
      });
    }
  });

  console.log(`Superuser ready: ${EMAIL}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
