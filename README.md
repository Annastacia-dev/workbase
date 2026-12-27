# Workbase

Multi-tenant HR management for Kenyan organizations. This pass ships the **Organization** foundation: auth, tenant isolation, onboarding, and organization settings.

## Stack

- Next.js (App Router, TypeScript, Server Actions)
- shadcn/ui + Tailwind CSS + Geist
- Prisma + Neon Postgres
- Better Auth (email and password)
- Zod

## Multi-tenancy

Shared database, shared schema, `organizationId` discriminator:

1. **Application:** every tenant-scoped server action and page calls `getCurrentOrg()` from `lib/auth/get-current-org.ts` and scopes Prisma queries with that org id. Never trust a client-supplied `organizationId`.
2. **Database:** RLS policies in `prisma/migrations/20261224000000_init/migration.sql`, keyed on `SET LOCAL app.current_user_id`. Neon's default owner role bypasses RLS, so these only apply if the app connects as a restricted role.

Platform admins can masquerade in an organization as any of its roles, from its admin page. `getCurrentOrg()` then returns that organization and role, so every page and permission check behaves as it would for a member. It is tied to their sign-in, ends after two hours, and is recorded in the `Masquerade` table. Changes made meanwhile are real.

v1 is one user → one organization. The `Membership` join table is ready for multi-org users later.

## Setup

```bash
pnpm install
cp .env.example .env
```

Fill in both Neon connection strings (`DATABASE_URL` pooled, `DIRECT_URL` direct), a random `BETTER_AUTH_SECRET`, and the superuser login.

Apply migrations and create the platform admin:

```bash
pnpm db:deploy
pnpm db:seed-superuser
```

To try the app with sample data, run `pnpm db:seed-demo`. It adds "Savanna Foods Group (Demo)", a made-up company with branches, departments and employees in four countries. To see it, sign up, then have the platform admin add you to it as an owner.

Emails go through [Resend](https://resend.com). Set `RESEND_API_KEY` and `EMAIL_FROM` to turn them on. Without them, invitation links are shown on screen to share by hand, nobody has to confirm their email, and password reset is unavailable (in development its link is printed in the terminal).

Use `pnpm db:migrate` only when changing the schema in development.

```bash
pnpm dev
```

## Routes

| Path | Purpose |
| --- | --- |
| `/signup` | Email/password sign up |
| `/login` | Sign in |
| `/pending` | Shown until a platform admin adds the user to an organization |
| `/invite/[token]` | Accept an invitation to an organization |
| `/forgot-password`, `/reset-password` | Choose a new password from an emailed link |
| `/verify-email` | Confirm an email address |
| `/admin` | List organizations (superuser only) |
| `/admin/organizations/new` | Create an organization |
| `/admin/organizations/[organizationId]` | Add and remove members, change roles, masquerade |
| `/dashboard` | Tenant home. Platform admins see it while masquerading |
| `/dashboard/invitations` | Invite people and manage open invitations |
| `/dashboard/settings/organization` | View/edit org (OWNER/ADMIN) |

Employees, payroll, and leave are out of scope for this pass.

## Brand

The logo is a "w" standing on a base. Files are in `public/brand`: the full logo and mark as SVG, PNG versions of the logo, app icons, and the pattern. In the app, use `Logo` and `LogoMark` from `components/brand/logo.tsx`.

| Color | Hex | Tailwind |
| --- | --- | --- |
| Indigo | `#2F3CB3` | `brand`, `primary` |
| Deep indigo | `#1A2059` | `brand-deep` |
| Marigold | `#F6B93B` | `sun` |
| Ink | `#151833` | `foreground` |

Headings use Gabarito and everything else uses Geist. The favicon, Apple icon and share image are in `app/`.
