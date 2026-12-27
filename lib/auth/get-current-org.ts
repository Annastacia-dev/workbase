import "server-only";

import { redirect } from "next/navigation";

import { getAuthenticatedUser } from "@/lib/auth/session";
import { isSuperuser } from "@/lib/auth/superuser";
import { prisma } from "@/lib/db/prisma";
import { findMasquerade } from "@/lib/masquerade/service";
import type {
  Membership,
  Organization,
  OrganizationDomain,
  Role,
} from "@prisma/client";

export type CurrentOrganization = Organization & {
  domains: OrganizationDomain[];
};

export type CurrentOrgContext = {
  organization: CurrentOrganization;
  /** Null while a platform admin is masquerading. */
  membership: Membership | null;
  /** Set only while a platform admin is masquerading. */
  masqueradeId?: string;
  role: Role;
  user: {
    id: string;
    email: string | null;
  };
};

export async function getCurrentMembership() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return null;
  }

  const membership = await prisma.membership.findFirst({
    where: { userId: user.id },
    include: {
      role: true,
      organization: {
        include: { domains: { orderBy: { domain: "asc" } } },
      },
    },
  });

  if (!membership) {
    return { user, membership: null };
  }

  return { user, membership };
}

/**
 * Resolves the active organization from the authenticated session.
 * Never accepts a client-supplied organizationId.
 * For a platform admin it is the one they are masquerading in, if any.
 *
 * Import this from every future tenant-scoped module.
 */
export async function getCurrentOrg(): Promise<CurrentOrgContext> {
  const result = await getCurrentMembership();

  if (!result) {
    redirect("/login");
  }

  if (await isSuperuser(result.user.id)) {
    const masquerade = await findMasquerade(result.user.sessionId);
    if (!masquerade?.role) redirect("/admin");
    return {
      organization: masquerade.organization,
      membership: null,
      masqueradeId: masquerade.id,
      role: masquerade.role,
      user: result.user,
    };
  }

  if (!result.membership) {
    redirect("/pending");
  }

  return {
    organization: result.membership.organization,
    membership: result.membership,
    role: result.membership.role,
    user: result.user,
  };
}
