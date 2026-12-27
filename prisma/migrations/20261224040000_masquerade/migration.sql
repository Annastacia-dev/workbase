-- CreateTable
CREATE TABLE "Masquerade" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "organizationId" TEXT NOT NULL,
    "roleId" TEXT,
    "roleName" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "endedAt" TIMESTAMP(3),

    CONSTRAINT "Masquerade_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Masquerade_sessionId_idx" ON "Masquerade"("sessionId");

-- CreateIndex
CREATE INDEX "Masquerade_organizationId_startedAt_idx" ON "Masquerade"("organizationId", "startedAt");

-- AddForeignKey
ALTER TABLE "Masquerade" ADD CONSTRAINT "Masquerade_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Masquerade" ADD CONSTRAINT "Masquerade_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Masquerade" ADD CONSTRAINT "Masquerade_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE SET NULL ON UPDATE CASCADE;


ALTER TABLE "Masquerade" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "masquerade_superuser" ON "Masquerade" FOR ALL
  USING (public.is_app_superuser());

-- While masquerading, a platform admin passes the same checks as a member with
-- that role.
CREATE FUNCTION public.is_masquerading(role_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT public.is_app_superuser() AND EXISTS (
    SELECT 1
    FROM public."Masquerade" q
    WHERE q."userId"::text = public.current_app_user_id()
      AND q."roleId" = role_id
      AND q."endedAt" IS NULL
      AND q."expiresAt" > (now() AT TIME ZONE 'UTC')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_organization_owner(organization_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public."Role" r
    LEFT JOIN public."Membership" m
      ON m."roleId" = r.id
      AND m."userId"::text = public.current_app_user_id()
    WHERE r."organizationId" = organization_id
      AND r."isOwner"
      AND (m.id IS NOT NULL OR public.is_masquerading(r.id))
  );
$$;

CREATE OR REPLACE FUNCTION public.has_permission(organization_id text, permission public."Permission")
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT public.is_organization_owner(organization_id) OR EXISTS (
    SELECT 1
    FROM public."Role" r
    LEFT JOIN public."Membership" m
      ON m."roleId" = r.id
      AND m."userId"::text = public.current_app_user_id()
    WHERE r."organizationId" = organization_id
      AND permission = ANY (r.permissions)
      AND (m.id IS NOT NULL OR public.is_masquerading(r.id))
  );
$$;

CREATE POLICY "branch_select_superuser" ON "Branch" FOR SELECT
  USING (public.is_app_superuser());

CREATE POLICY "department_select_superuser" ON "Department" FOR SELECT
  USING (public.is_app_superuser());

CREATE POLICY "employee_select_superuser" ON "Employee" FOR SELECT
  USING (public.is_app_superuser());
