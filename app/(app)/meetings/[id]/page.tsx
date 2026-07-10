import { notFound } from "next/navigation";
import { requireSession, canManageTeam } from "@/lib/auth";
import { db } from "@/lib/db";
import { AttendanceRow } from "./attendance-row";

export default async function MeetingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireSession();
  const { id } = await params;

  const meeting = await db.meeting.findUnique({
    where: { id },
    include: {
      team: { select: { id: true, name: true } },
      attendance: true,
      createdBy: { select: { name: true } },
    },
  });
  if (!meeting) notFound();

  // Roster: team meeting → that team; org-wide → everyone.
  const roster = await db.user.findMany({
    where: meeting.teamId ? { teamId: meeting.teamId } : {},
    orderBy: [{ role: "asc" }, { name: "asc" }],
    select: { id: true, name: true, title: true },
  });

  const canMark =
    meeting.teamId === null
      ? session.role === "EXEC"
      : canManageTeam(session, meeting.teamId);

  const byUser = new Map(meeting.attendance.map((a) => [a.userId, a.status]));

  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-xs text-ink-muted">
        {meeting.team?.name ?? "Org-wide"} ·{" "}
        {meeting.date.toLocaleString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        })}{" "}
        · created by {meeting.createdBy.name}
      </p>
      <h1 className="mb-5 mt-1 text-xl font-semibold">{meeting.title}</h1>

      {!canMark && (
        <p className="mb-3 text-xs text-ink-muted">
          Attendance is marked by the team lead or C-suite.
        </p>
      )}

      <div className="overflow-hidden rounded-xl border border-hairline bg-surface">
        {roster.map((person) => (
          <AttendanceRow
            key={person.id}
            meetingId={meeting.id}
            userId={person.id}
            name={person.name}
            title={person.title}
            status={byUser.get(person.id) ?? null}
            canMark={canMark}
          />
        ))}
      </div>
    </div>
  );
}
