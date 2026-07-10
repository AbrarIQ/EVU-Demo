import { requireSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { seriesColor, OTHER_COLOR } from "@/lib/palette";
import { DonutChart, RateBarList, type Slice } from "./charts";

export default async function DashboardPage() {
  const session = await requireSession();
  const orgWide = session.role === "EXEC";
  // Execs see the whole org; managers and members see their team. An empty
  // string matches no team, so a teamless non-exec sees an empty dashboard.
  const teamFilter = orgWide ? {} : { teamId: session.teamId ?? "" };

  const [users, teams, contributions, tasksInFlight, meetings] =
    await Promise.all([
      db.user.findMany({
        where: teamFilter,
        orderBy: { createdAt: "asc" },
        select: { id: true, name: true, teamId: true },
      }),
      db.team.findMany({ orderBy: { name: "asc" } }),
      db.contribution.findMany({
        include: { user: { select: { teamId: true } } },
      }),
      db.task.count({
        where: { ...teamFilter, status: { in: ["IN_PROGRESS", "REVIEW"] } },
      }),
      db.meeting.findMany({
        where: orgWide ? {} : { OR: [{ teamId: session.teamId }, { teamId: null }] },
        include: { attendance: { select: { userId: true, status: true } } },
      }),
    ]);

  const userIds = new Set(users.map((u) => u.id));
  const scoped = contributions.filter((c) => userIds.has(c.userId));

  // --- Stat tiles -----------------------------------------------------------
  const totalPoints = scoped.reduce((sum, c) => sum + c.points, 0);
  const tasksDone = scoped.filter((c) => c.type === "TASK_COMPLETED").length;
  const allMarks = meetings.flatMap((m) =>
    m.attendance.filter((a) => userIds.has(a.userId))
  );
  const attendedMarks = allMarks.filter(
    (a) => a.status === "PRESENT" || a.status === "LATE"
  );
  const attendanceRate =
    allMarks.length > 0
      ? Math.round((attendedMarks.length / allMarks.length) * 100)
      : null;

  // --- Contribution share by member: only 8 palette slots exist, so the top 8
  // by points get slots (assigned in stable roster order, not rank order) and
  // the remainder folds into a single gray "Other" slice.
  const pointsByUser = new Map<string, number>();
  for (const c of scoped) {
    pointsByUser.set(c.userId, (pointsByUser.get(c.userId) ?? 0) + c.points);
  }
  const rosterIndex = new Map(users.map((u, i) => [u.id, i]));
  const ranked = users
    .map((u) => ({ id: u.id, name: u.name, value: pointsByUser.get(u.id) ?? 0 }))
    .filter((e) => e.value > 0)
    .sort((a, b) => b.value - a.value);
  const kept = ranked.slice(0, 8);
  const rest = ranked.slice(8);
  const colorByUser = new Map(
    [...kept]
      .sort((a, b) => rosterIndex.get(a.id)! - rosterIndex.get(b.id)!)
      .map((e, i) => [e.id, seriesColor(i)])
  );
  const memberSlices: Slice[] = kept.map((e) => ({
    name: e.name,
    value: e.value,
    color: colorByUser.get(e.id)!,
  }));
  if (rest.length > 0) {
    memberSlices.push({
      name: `Other (${rest.length})`,
      value: rest.reduce((sum, e) => sum + e.value, 0),
      color: OTHER_COLOR,
    });
  }

  // --- Contribution share by team (exec view) --------------------------------
  const colorByTeam = new Map(teams.map((t, i) => [t.id, seriesColor(i)]));
  const teamSlices: Slice[] = teams
    .map((t) => ({
      name: t.name,
      value: contributions
        .filter((c) => c.user.teamId === t.id)
        .reduce((sum, c) => sum + c.points, 0),
      color: colorByTeam.get(t.id)!,
    }))
    .filter((e) => e.value > 0)
    .sort((a, b) => b.value - a.value);

  // --- Attendance rate per member --------------------------------------------
  const marksByUser = new Map<string, { total: number; attended: number }>();
  for (const a of allMarks) {
    const entry = marksByUser.get(a.userId) ?? { total: 0, attended: 0 };
    entry.total += 1;
    if (a.status === "PRESENT" || a.status === "LATE") entry.attended += 1;
    marksByUser.set(a.userId, entry);
  }
  const attendanceRows = users
    .map((u) => {
      const m = marksByUser.get(u.id);
      return m
        ? { name: u.name, pct: Math.round((m.attended / m.total) * 100) }
        : null;
    })
    .filter((r): r is { name: string; pct: number } => r !== null)
    .sort((a, b) => b.pct - a.pct);

  const teamName = orgWide
    ? "All of EVU Ventures"
    : teams.find((t) => t.id === session.teamId)?.name ?? "Your team";

  const tiles = [
    { label: "Contribution points", value: totalPoints },
    { label: "Tasks completed", value: tasksDone },
    {
      label: "Attendance rate",
      value: attendanceRate === null ? "—" : `${attendanceRate}%`,
    },
    { label: "Tasks in flight", value: tasksInFlight },
  ];

  return (
    <div>
      <h1 className="text-xl font-semibold">Dashboard</h1>
      <p className="mb-5 text-sm text-ink-secondary">{teamName}</p>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((tile) => (
          <div
            key={tile.label}
            className="rounded-xl border border-hairline bg-surface p-4"
          >
            <p className="text-xs text-ink-muted">{tile.label}</p>
            <p className="mt-1 text-3xl font-semibold">{tile.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-hairline bg-surface p-5">
          <h2 className="mb-1 text-sm font-semibold">
            Contribution share by member
          </h2>
          <p className="mb-4 text-xs text-ink-muted">
            All logged points — tasks, attendance, and manual credits
          </p>
          {memberSlices.length > 0 ? (
            <DonutChart data={memberSlices} unit="pts" />
          ) : (
            <p className="py-8 text-center text-sm text-ink-muted">
              No contributions yet.
            </p>
          )}
        </section>

        {orgWide && teamSlices.length > 0 && (
          <section className="rounded-xl border border-hairline bg-surface p-5">
            <h2 className="mb-1 text-sm font-semibold">
              Contribution share by team
            </h2>
            <p className="mb-4 text-xs text-ink-muted">
              How effort splits across the org
            </p>
            <DonutChart data={teamSlices} unit="pts" />
          </section>
        )}

        <section className="rounded-xl border border-hairline bg-surface p-5">
          <h2 className="mb-1 text-sm font-semibold">Attendance by member</h2>
          <p className="mb-4 text-xs text-ink-muted">
            Share of meetings attended (present or late)
          </p>
          {attendanceRows.length > 0 ? (
            <RateBarList data={attendanceRows} />
          ) : (
            <p className="py-8 text-center text-sm text-ink-muted">
              No attendance taken yet.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
