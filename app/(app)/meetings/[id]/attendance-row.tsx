"use client";

import { useOptimistic, useTransition } from "react";
import { setAttendance } from "../../actions";
import { ATTENDANCE_STATUSES, type AttendanceStatus } from "@/lib/constants";

const STATUS_STYLE: Record<AttendanceStatus, string> = {
  PRESENT: "bg-[var(--status-good)] text-white border-transparent",
  LATE: "bg-[var(--status-warning)] text-black border-transparent",
  ABSENT: "bg-[var(--status-critical)] text-white border-transparent",
  EXCUSED: "bg-[var(--ink-muted)] text-white border-transparent",
};

const STATUS_LABEL: Record<AttendanceStatus, string> = {
  PRESENT: "Present",
  LATE: "Late",
  ABSENT: "Absent",
  EXCUSED: "Excused",
};

export function AttendanceRow({
  meetingId,
  userId,
  name,
  title,
  status,
  canMark,
}: {
  meetingId: string;
  userId: string;
  name: string;
  title: string | null;
  status: string | null;
  canMark: boolean;
}) {
  const [, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(
    status,
    (_state, next: AttendanceStatus) => next
  );

  return (
    <div className="flex items-center gap-3 border-b border-hairline px-4 py-2.5 last:border-0">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{name}</p>
        {title && <p className="truncate text-xs text-ink-muted">{title}</p>}
      </div>

      {canMark ? (
        <div className="flex gap-1">
          {ATTENDANCE_STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() =>
                startTransition(async () => {
                  setOptimistic(s);
                  await setAttendance(meetingId, userId, s);
                })
              }
              className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                optimistic === s
                  ? STATUS_STYLE[s]
                  : "border-hairline text-ink-secondary hover:bg-background"
              }`}
            >
              {STATUS_LABEL[s]}
            </button>
          ))}
        </div>
      ) : (
        <span
          className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
            optimistic
              ? STATUS_STYLE[optimistic as AttendanceStatus]
              : "border-hairline text-ink-muted"
          }`}
        >
          {optimistic ? STATUS_LABEL[optimistic as AttendanceStatus] : "Not marked"}
        </span>
      )}
    </div>
  );
}
