import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { createMeeting } from "../actions";

export default async function MeetingsPage() {
  const session = await requireSession();

  const [meetings, teams] = await Promise.all([
    db.meeting.findMany({
      include: {
        team: { select: { name: true } },
        attendance: { select: { status: true } },
      },
      orderBy: { date: "desc" },
    }),
    db.team.findMany({ orderBy: { name: "asc" } }),
  ]);

  const canCreate = session.role !== "MEMBER";
  const creatableTeams =
    session.role === "EXEC"
      ? teams
      : teams.filter((t) => t.id === session.teamId);

  return (
    <div>
      <h1 className="mb-5 text-xl font-semibold">Meetings</h1>

      {canCreate && (
        <form
          action={createMeeting}
          className="mb-6 flex flex-wrap items-end gap-2 rounded-xl border border-hairline bg-surface p-3"
        >
          <div className="min-w-48 flex-1">
            <label htmlFor="m-title" className="text-xs font-medium text-ink-secondary">
              New meeting
            </label>
            <input
              id="m-title"
              name="title"
              required
              placeholder="e.g. Growth weekly sync"
              className="mt-1 w-full rounded-lg border border-hairline bg-white px-3 py-1.5 text-sm outline-none focus:border-[var(--series-1)]"
            />
          </div>
          <div>
            <label htmlFor="m-date" className="text-xs font-medium text-ink-secondary">
              Date &amp; time
            </label>
            <input
              id="m-date"
              name="date"
              type="datetime-local"
              required
              className="mt-1 rounded-lg border border-hairline bg-white px-2 py-1.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="m-team" className="text-xs font-medium text-ink-secondary">
              Scope
            </label>
            <select
              id="m-team"
              name="teamId"
              className="mt-1 rounded-lg border border-hairline bg-white px-2 py-1.5 text-sm"
            >
              {session.role === "EXEC" && <option value="ORG">Org-wide</option>}
              {creatableTeams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[var(--series-1)] px-4 py-1.5 text-sm font-semibold text-white hover:opacity-90"
          >
            Create
          </button>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-hairline bg-surface">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-hairline text-left text-xs text-ink-muted">
              <th className="px-4 py-2.5 font-medium">Meeting</th>
              <th className="px-4 py-2.5 font-medium">Scope</th>
              <th className="px-4 py-2.5 font-medium">Date</th>
              <th className="px-4 py-2.5 font-medium">Attendance</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {meetings.map((m) => {
              const present = m.attendance.filter(
                (a) => a.status === "PRESENT" || a.status === "LATE"
              ).length;
              return (
                <tr key={m.id} className="border-b border-hairline last:border-0">
                  <td className="px-4 py-2.5 font-medium">{m.title}</td>
                  <td className="px-4 py-2.5 text-ink-secondary">
                    {m.team?.name ?? "Org-wide"}
                  </td>
                  <td className="px-4 py-2.5 text-ink-secondary">
                    {m.date.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </td>
                  <td className="px-4 py-2.5 text-ink-secondary">
                    {m.attendance.length > 0
                      ? `${present}/${m.attendance.length} attended`
                      : "Not taken"}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <Link
                      href={`/meetings/${m.id}`}
                      className="text-sm font-medium text-[var(--series-1)] hover:underline"
                    >
                      Open
                    </Link>
                  </td>
                </tr>
              );
            })}
            {meetings.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-ink-muted">
                  No meetings yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
