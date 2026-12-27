/** When a masquerade started and ended, in the organization's own timezone. */
export function visitTime(
  visit: {
    startedAt: Date;
    endedAt: Date | null;
    expiresAt: Date;
    roleId: string | null;
  },
  timeZone: string
) {
  const format = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  });
  const end = visit.endedAt ?? visit.expiresAt;
  if (end <= new Date()) return format.formatRange(visit.startedAt, end);
  // Deleting the role ended this one, at a time nobody recorded.
  if (!visit.roleId) return format.format(visit.startedAt);
  return `${format.format(visit.startedAt)} – now`;
}
