-- Each organization defines its own roles. Every existing organization gets the
-- four old roles, and every member keeps the one they had.

CREATE TYPE "Permission" AS ENUM ('MANAGE_ORGANIZATION', 'MANAGE_STRUCTURE', 'MANAGE_EMPLOYEES', 'VIEW_EMPLOYEE_DETAILS');

CREATE TABLE "Role" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "permissions" "Permission"[],
    "isOwner" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Role_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Role_id_organizationId_key" ON "Role"("id", "organizationId");
CREATE UNIQUE INDEX "Role_organizationId_name_key" ON "Role"("organizationId", "name");
CREATE UNIQUE INDEX "Role_one_owner_role_per_organization" ON "Role"("organizationId") WHERE "isOwner";

ALTER TABLE "Role" ADD CONSTRAINT "Role_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "Role" ("id", "organizationId", "name", "permissions", "isOwner", "updatedAt")
SELECT gen_random_uuid()::text, o.id, r.name, r.permissions::"Permission"[], r.name = 'Owner', now()
FROM "Organization" o
CROSS JOIN (VALUES
  ('Owner', '{}'),
  ('Admin', '{MANAGE_ORGANIZATION,MANAGE_STRUCTURE,MANAGE_EMPLOYEES,VIEW_EMPLOYEE_DETAILS}'),
  ('HR manager', '{MANAGE_STRUCTURE,MANAGE_EMPLOYEES,VIEW_EMPLOYEE_DETAILS}'),
  ('Employee', '{}')
) AS r(name, permissions);

ALTER TABLE "Membership" ADD COLUMN "roleId" TEXT;

UPDATE "Membership" m
SET "roleId" = r.id
FROM "Role" r
WHERE r."organizationId" = m."organizationId"
  AND r.name = CASE m.role
    WHEN 'OWNER' THEN 'Owner'
    WHEN 'ADMIN' THEN 'Admin'
    WHEN 'HR_MANAGER' THEN 'HR manager'
    WHEN 'EMPLOYEE' THEN 'Employee'
  END;

ALTER TABLE "Membership" ALTER COLUMN "roleId" SET NOT NULL;

CREATE INDEX "Membership_roleId_idx" ON "Membership"("roleId");
ALTER TABLE "Membership" ADD CONSTRAINT "Membership_roleId_organizationId_fkey" FOREIGN KEY ("roleId", "organizationId") REFERENCES "Role"("id", "organizationId") ON DELETE NO ACTION ON UPDATE CASCADE;

-- Row-level security: check the member's permissions instead of a fixed role.
CREATE FUNCTION public.is_organization_owner(organization_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public."Membership" m
    JOIN public."Role" r ON r.id = m."roleId"
    WHERE m."userId"::text = public.current_app_user_id()
      AND m."organizationId" = organization_id
      AND r."isOwner"
  );
$$;

CREATE FUNCTION public.has_permission(organization_id text, permission public."Permission")
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT public.is_organization_owner(organization_id) OR EXISTS (
    SELECT 1
    FROM public."Membership" m
    JOIN public."Role" r ON r.id = m."roleId"
    WHERE m."userId"::text = public.current_app_user_id()
      AND m."organizationId" = organization_id
      AND permission = ANY (r.permissions)
  );
$$;

DROP POLICY "organizations_update_manager" ON "Organization";
CREATE POLICY "organizations_update_manager" ON "Organization" FOR UPDATE
  USING (public.has_permission(id, 'MANAGE_ORGANIZATION'));

DROP POLICY "organization_domains_manage" ON "OrganizationDomain";
CREATE POLICY "organization_domains_manage" ON "OrganizationDomain" FOR ALL
  USING (
    public.is_app_superuser()
    OR public.has_permission("organizationId", 'MANAGE_ORGANIZATION')
  );

DROP POLICY "branch_manage" ON "Branch";
CREATE POLICY "branch_manage" ON "Branch" FOR ALL
  USING (public.has_permission("organizationId", 'MANAGE_STRUCTURE'));

DROP POLICY "department_manage" ON "Department";
CREATE POLICY "department_manage" ON "Department" FOR ALL
  USING (public.has_permission("organizationId", 'MANAGE_STRUCTURE'));

-- Marking a department head as left also clears them as head.
CREATE POLICY "department_update_employee_manager" ON "Department" FOR UPDATE
  USING (public.has_permission("organizationId", 'MANAGE_EMPLOYEES'));

DROP POLICY "employee_manage" ON "Employee";
CREATE POLICY "employee_manage" ON "Employee" FOR ALL
  USING (public.has_permission("organizationId", 'MANAGE_EMPLOYEES'));

ALTER TABLE "Role" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "role_select_member" ON "Role" FOR SELECT
  USING (
    "organizationId" IN (
      SELECT "organizationId" FROM "Membership"
      WHERE "userId"::text = public.current_app_user_id()
    )
  );

CREATE POLICY "role_manage" ON "Role" FOR ALL
  USING (
    public.is_app_superuser()
    OR public.is_organization_owner("organizationId")
  );

-- Owners see their members and change their roles. Adding and removing members
-- stays with platform admins.
CREATE POLICY "memberships_select_owner" ON "Membership" FOR SELECT
  USING (public.is_organization_owner("organizationId"));

CREATE POLICY "memberships_update_owner" ON "Membership" FOR UPDATE
  USING (public.is_organization_owner("organizationId"));

CREATE POLICY "users_select_owner" ON "User" FOR SELECT
  USING (
    id IN (
      SELECT "userId" FROM "Membership"
      WHERE public.is_organization_owner("organizationId")
    )
  );

ALTER TABLE "Membership" DROP COLUMN "role";
DROP TYPE "MembershipRole";
