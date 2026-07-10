import Link from "next/link";
import { requireSession, canManageTeam } from "@/lib/auth";
import { db } from "@/lib/db";
import { createTask } from "../actions";
import { KanbanBoard } from "./kanban";

export default async function BoardPage({
  searchParams,
}: {
  searchParams: Promise<{ team?: string }>;
}) {
  const session = await requireSession();
  const { team: teamParam } = await searchParams;

  const teams = await db.team.findMany({ orderBy: { name: "asc" } });
  const activeTeamId =
    teams.find((t) => t.id === teamParam)?.id ??
    session.teamId ??
    teams[0]?.id;

  if (!activeTeamId) {
    return <p className="text-ink-secondary">No teams yet.</p>;
  }

  const [tasks, roster] = await Promise.all([
    db.task.findMany({
      where: { teamId: activeTeamId },
      include: { assignee: { select: { id: true, name: true } } },
      orderBy: { createdAt: "asc" },
    }),
    db.user.findMany({
      where: { teamId: activeTeamId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  const canEdit =
    session.role === "MEMBER"
      ? activeTeamId === session.teamId
      : canManageTeam(session, activeTeamId);
  const activeTeam = teams.find((t) => t.id === activeTeamId)!;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">Board</h1>
        <div className="flex gap-1 rounded-lg border border-hairline bg-surface p-1">
          {teams.map((t) => (
            <Link
              key={t.id}
              href={`/board?team=${t.id}`}
              className={`rounded-md px-3 py-1 text-sm font-medium ${
                t.id === activeTeamId
                  ? "bg-[var(--series-1)] text-white"
                  : "text-ink-secondary hover:bg-background"
              }`}
            >
              {t.name}
            </Link>
          ))}
        </div>
        {!canEdit && (
          <span className="text-xs text-ink-muted">view only</span>
        )}
      </div>

      {canEdit && (
        <form
          action={createTask}
          className="mb-5 flex flex-wrap items-end gap-2 rounded-xl border border-hairline bg-surface p-3"
        >
          <input type="hidden" name="teamId" value={activeTeam.id} />
          <div className="min-w-48 flex-1">
            <label htmlFor="new-title" className="text-xs font-medium text-ink-secondary">
              New card
            </label>
            <input
              id="new-title"
              name="title"
              required
              placeholder="What needs doing?"
              className="mt-1 w-full rounded-lg border border-hairline bg-white px-3 py-1.5 text-sm outline-none focus:border-[var(--series-1)]"
            />
          </div>
          <div>
            <label htmlFor="new-assignee" className="text-xs font-medium text-ink-secondary">
              Assignee
            </label>
            <select
              id="new-assignee"
              name="assigneeId"
              className="mt-1 rounded-lg border border-hairline bg-white px-2 py-1.5 text-sm"
              defaultValue={session.role === "MEMBER" ? session.userId : ""}
            >
              <option value="">Unassigned</option>
              {roster.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="new-points" className="text-xs font-medium text-ink-secondary">
              Points
            </label>
            <input
              id="new-points"
              name="points"
              type="number"
              min={1}
              max={13}
              defaultValue={1}
              className="mt-1 w-20 rounded-lg border border-hairline bg-white px-2 py-1.5 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[var(--series-1)] px-4 py-1.5 text-sm font-semibold text-white hover:opacity-90"
          >
            Add
          </button>
        </form>
      )}

      <KanbanBoard
        tasks={tasks.map((t) => ({
          id: t.id,
          title: t.title,
          status: t.status,
          points: t.points,
          assigneeName: t.assignee?.name ?? null,
        }))}
        canEdit={canEdit}
      />
    </div>
  );
}
