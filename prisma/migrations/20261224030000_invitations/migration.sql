-- AlterTable
ALTER TABLE "Employee" ADD COLUMN     "userId" UUID;

-- CreateTable
CREATE TABLE "Invitation" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "invitedById" UUID,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "emailedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Invitation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RateLimit" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "resetAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "Invitation_tokenHash_key" ON "Invitation"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "Invitation_organizationId_email_key" ON "Invitation"("organizationId", "email");

-- CreateIndex
CREATE INDEX "RateLimit_resetAt_idx" ON "RateLimit"("resetAt");

-- CreateIndex
CREATE UNIQUE INDEX "Employee_organizationId_userId_key" ON "Employee"("organizationId", "userId");

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invitation" ADD CONSTRAINT "Invitation_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invitation" ADD CONSTRAINT "Invitation_roleId_organizationId_fkey" FOREIGN KEY ("roleId", "organizationId") REFERENCES "Role"("id", "organizationId") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invitation" ADD CONSTRAINT "Invitation_invitedById_fkey" FOREIGN KEY ("invitedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Link the logins that already belong to an employee's organization.
UPDATE "Employee" e
SET "userId" = u.id
FROM "User" u
JOIN "Membership" m ON m."userId" = u.id
WHERE m."organizationId" = e."organizationId"
  AND u.email = e.email
  AND e.status <> 'LEFT';

-- Platform admins are created from the command line, not by signing up, so
-- they have no email to confirm.
UPDATE "User" SET "emailVerified" = true WHERE "isSuperuser";

ALTER TABLE "RateLimit" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Invitation" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "invitation_manage" ON "Invitation" FOR ALL
  USING (
    public.is_app_superuser()
    OR public.has_permission("organizationId", 'MANAGE_EMPLOYEES')
  );

-- People managers see who has a login, and remove it when someone leaves.
-- Only owners can remove an owner.
CREATE POLICY "memberships_select_people_manager" ON "Membership" FOR SELECT
  USING (public.has_permission("organizationId", 'MANAGE_EMPLOYEES'));

CREATE POLICY "memberships_delete_people_manager" ON "Membership" FOR DELETE
  USING (
    public.is_organization_owner("organizationId")
    OR (
      public.has_permission("organizationId", 'MANAGE_EMPLOYEES')
      AND "roleId" NOT IN (SELECT id FROM "Role" WHERE "isOwner")
    )
  );

CREATE POLICY "users_select_people_manager" ON "User" FOR SELECT
  USING (
    id IN (
      SELECT "userId" FROM "Membership"
      WHERE public.has_permission("organizationId", 'MANAGE_EMPLOYEES')
    )
  );
