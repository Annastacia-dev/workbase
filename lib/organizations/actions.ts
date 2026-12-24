"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentOrg } from "@/lib/auth/get-current-org";
import { requireSuperuser } from "@/lib/auth/superuser";
import { withTenantContext } from "@/lib/db/tenant-context";
import { RuleError } from "@/lib/errors";
import { countryLabel, countryTimezone } from "@/lib/organizations/constants";
import { parseOrganizationDomains } from "@/lib/organizations/domains";
import {
  createOrganizationSchema,
  emptyToUndefined,
  resolveOperatingCountries,
  updateOrganizationSchema,
} from "@/lib/organizations/schema";
import { allocateUniqueSlug } from "@/lib/organizations/slug";
import { can, DEFAULT_ROLES } from "@/lib/roles/permissions";
import { lockStructure } from "@/lib/structure/service";

export type OrganizationActionState = {
  error?: string;
  fieldErrors?: Record<string, string[]>;
};

export async function createOrganization(
  values: unknown
): Promise<OrganizationActionState | void> {
  const { user } = await requireSuperuser();

  const parsed = createOrganizationSchema.safeParse(values);
  if (!parsed.success) {
    return {
      error: "Please correct the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const domains = parseOrganizationDomains(parsed.data.domains);
  if ("error" in domains) {
    return {
      error: domains.error,
      fieldErrors: { domains: [domains.error] },
    };
  }

  try {
    await withTenantContext(user.id, async (tx) => {
      const slug = await allocateUniqueSlug(tx, parsed.data.name);
      const countries = resolveOperatingCountries(
        parsed.data.structure,
        parsed.data.country,
        parsed.data.countries
      );

      await tx.organization.create({
        data: {
          name: parsed.data.name,
          slug,
          industry: emptyToUndefined(parsed.data.industry),
          size: parsed.data.size,
          companyType: parsed.data.companyType,
          structure: parsed.data.structure,
          country: parsed.data.country,
          countries,
          timezone: countryTimezone(parsed.data.country),
          roles: { create: DEFAULT_ROLES },
          domains: {
            create: domains.domains.map((domain) => ({ domain })),
          },
        },
      });
    });
  } catch {
    return {
      error: "Could not create the organization. Please try again.",
    };
  }

  revalidatePath("/admin");
  redirect("/admin");
}

export async function updateOrganization(
  values: unknown
): Promise<OrganizationActionState> {
  const { organization, role, user } = await getCurrentOrg();

  if (!can(role, "MANAGE_ORGANIZATION")) {
    return { error: "Your role doesn’t allow this change." };
  }

  const parsed = updateOrganizationSchema.safeParse(values);
  if (!parsed.success) {
    return {
      error: "Please correct the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const domains = parseOrganizationDomains(parsed.data.domains);
  if ("error" in domains) {
    return {
      error: domains.error,
      fieldErrors: { domains: [domains.error] },
    };
  }

  try {
    await withTenantContext(user.id, async (tx) => {
      const countries = resolveOperatingCountries(
        parsed.data.structure,
        parsed.data.country,
        parsed.data.countries
      );

      await lockStructure(tx, organization.id);
      const branch = await tx.branch.findFirst({
        where: {
          organizationId: organization.id,
          country: { notIn: countries },
        },
      });
      if (branch) {
        throw new RuleError(
          `${countryLabel(branch.country)} still has branches. Remove them before removing the country.`
        );
      }

      await tx.organizationDomain.deleteMany({
        where: { organizationId: organization.id },
      });

      await tx.organization.update({
        where: { id: organization.id },
        data: {
          name: parsed.data.name,
          industry: emptyToUndefined(parsed.data.industry),
          size: parsed.data.size,
          companyType: parsed.data.companyType,
          structure: parsed.data.structure,
          country: parsed.data.country,
          countries,
          timezone: parsed.data.timezone ?? organization.timezone,
          domains: {
            create: domains.domains.map((domain) => ({ domain })),
          },
        },
      });
    });
  } catch (error) {
    if (error instanceof RuleError) return { error: error.message };
    return { error: "Could not update the organization. Please try again." };
  }

  revalidatePath("/dashboard/settings/organization");
  revalidatePath("/dashboard");
  return {};
}
