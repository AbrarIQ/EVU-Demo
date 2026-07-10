import { requireSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { addManualContribution } from "../actions";
import {
  CONTRIBUTION_TYPE_LABELS,
  type ContributionType,
} from "@/lib/constants";

const TYPE_DOT: Record<ContributionType, string> = {
  TASK_COMPLETED: "var(--series-1)",
  MEETING_ATTENDED: "var(--series-2)",
  MANUAL: "var(--series-5)",
};

export default async function ContributionsPage() {
  const session = await requireSession();

  const [contributions, creditable] = await Promise.all([
    db.contribution.findMany({
      include: { user: { select: { name: true, team: { select: { name: true } } } } },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    session.role === "MEMBER"
      ? Promise.resolve([])
      : db.user.findMany({
          where:
            session.role === "MANAGER" ? { teamId: session.teamId } : {},
          orderBy: { name: "asc" },
          select: { id: true, name: true },
        }),
  ]);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-1 text-xl font-semibold">Contribution ledger</h1>
      <p className="mb-5 text-sm text-ink-secondary">
        Every task completed, meeting attended, and manually logged effort —
        the permanent record the analytics are built from.
      </p>

      {session.role !== "MEMBER" && (
        <form
          action={addManualContribution}
          className="mb-6 flex flex-wrap items-end gap-2 rounded-xl border border-hairline bg-surface p-3"
        >
          <div>
            <label htmlFor="c-user" className="text-xs font-medium text-ink-secondary">
              Credit member
            </label>
            <select
              id="c-user"
              name="userId"
              required
              className="mt-1 rounded-lg border border-hairline bg-white px-2 py-1.5 text-sm"
            >
              {creditable.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-48 flex-1">
            <label htmlFor="c-note" className="text-xs font-medium text-ink-secondary">
              For
            </label>
            <input
              id="c-note"
              name="note"
              required
              placeholder="e.g. Ran the workshop booth solo"
              className="mt-1 w-full rounded-lg border border-hairline bg-white px-3 py-1.5 text-sm outline-none focus:border-[var(--series-1)]"
            />
          </div>
          <div>
            <label htmlFor="c-points" className="text-xs font-medium text-ink-secondary">
              Points
            </label>
            <input
              id="c-points"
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
            Log
          </button>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-hairline bg-surface">
        {contributions.map((c) => (
          <div
            key={c.id}
            className="flex items-center gap-3 border-b border-hairline px-4 py-2.5 last:border-0"
          >
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ background: TYPE_DOT[c.type as ContributionType] }}
              aria-hidden
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">
                <span className="font-medium">{c.user.name}</span>{" "}
                <span className="text-ink-secondary">— {c.note}</span>
              </p>
              <p className="text-xs text-ink-muted">
                {CONTRIBUTION_TYPE_LABELS[c.type as ContributionType]}
                {c.user.team ? ` · ${c.user.team.name}` : ""} ·{" "}
                {c.createdAt.toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })}
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-background px-2 py-0.5 text-xs font-medium text-ink-secondary">
              +{c.points} pt{c.points === 1 ? "" : "s"}
            </span>
          </div>
        ))}
        {contributions.length === 0 && (
          <p className="px-4 py-8 text-center text-sm text-ink-muted">
            No contributions yet.
          </p>
        )}
      </div>
    </div>
  );
}
