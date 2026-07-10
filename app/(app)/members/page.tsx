import { requireSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLE_LABELS, type Role } from "@/lib/constants";

export default async function MembersPage() {
  await requireSession();

  const users = await db.user.findMany({
    include: {
      team: { select: { name: true } },
      contributions: { select: { points: true } },
      attendance: { select: { status: true } },
    },
    orderBy: [{ role: "desc" }, { name: "asc" }],
  });

  const rows = users
    .map((u) => {
      const points = u.contributions.reduce((sum, c) => sum + c.points, 0);
      const marked = u.attendance.length;
      const attended = u.attendance.filter(
        (a) => a.status === "PRESENT" || a.status === "LATE"
      ).length;
      return {
        id: u.id,
        name: u.name,
        title: u.title,
        role: u.role as Role,
        team: u.team?.name ?? "—",
        points,
        entries: u.contributions.length,
        attendance: marked > 0 ? Math.round((attended / marked) * 100) : null,
      };
    })
    .sort((a, b) => b.points - a.points);

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-5 text-xl font-semibold">Members</h1>
      <div className="overflow-x-auto rounded-xl border border-hairline bg-surface">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-hairline text-left text-xs text-ink-muted">
              <th className="px-4 py-2.5 font-medium">Name</th>
              <th className="px-4 py-2.5 font-medium">Role</th>
              <th className="px-4 py-2.5 font-medium">Team</th>
              <th className="px-4 py-2.5 text-right font-medium">Contribution pts</th>
              <th className="px-4 py-2.5 text-right font-medium">Entries</th>
              <th className="px-4 py-2.5 text-right font-medium">Attendance</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-hairline last:border-0">
                <td className="px-4 py-2.5">
                  <p className="font-medium">{r.name}</p>
                  {r.title && <p className="text-xs text-ink-muted">{r.title}</p>}
                </td>
                <td className="px-4 py-2.5 text-ink-secondary">
                  {ROLE_LABELS[r.role]}
                </td>
                <td className="px-4 py-2.5 text-ink-secondary">{r.team}</td>
                <td className="px-4 py-2.5 text-right font-medium tabular-nums">
                  {r.points}
                </td>
                <td className="px-4 py-2.5 text-right tabular-nums text-ink-secondary">
                  {r.entries}
                </td>
                <td className="px-4 py-2.5 text-right tabular-nums text-ink-secondary">
                  {r.attendance === null ? "—" : `${r.attendance}%`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
