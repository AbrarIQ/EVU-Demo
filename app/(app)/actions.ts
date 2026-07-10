"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireSession, canManageTeam } from "@/lib/auth";
import {
  TASK_STATUSES,
  ATTENDANCE_STATUSES,
  type TaskStatus,
  type AttendanceStatus,
} from "@/lib/constants";

// ---- Kanban ---------------------------------------------------------------

export async function createTask(formData: FormData) {
  const session = await requireSession();
  const title = String(formData.get("title") ?? "").trim();
  const teamId = String(formData.get("teamId") ?? "");
  const assigneeId = String(formData.get("assigneeId") ?? "") || null;
  const points = Math.max(1, Math.min(13, Number(formData.get("points") ?? 1)));
  if (!title || !teamId) return;

  // Members may only add cards to their own team's board.
  if (session.role === "MEMBER" && teamId !== session.teamId) return;
  if (session.role === "MANAGER" && !canManageTeam(session, teamId)) return;

  await db.task.create({
    data: { title, teamId, assigneeId, points, createdById: session.userId },
  });
  revalidatePath("/board");
}

export async function moveTask(taskId: string, status: TaskStatus) {
  const session = await requireSession();
  if (!TASK_STATUSES.includes(status)) return;

  const task = await db.task.findUnique({ where: { id: taskId } });
  if (!task) return;
  // Members can move cards on their own team's board; managers their team; execs any.
  if (session.role === "MEMBER" && task.teamId !== session.teamId) return;
  if (session.role === "MANAGER" && !canManageTeam(session, task.teamId)) return;
  if (task.status === status) return;

  const becameDone = status === "DONE" && task.status !== "DONE";
  const leftDone = task.status === "DONE" && status !== "DONE";

  await db.task.update({
    where: { id: taskId },
    data: { status, completedAt: becameDone ? new Date() : leftDone ? null : task.completedAt },
  });

  // Keep the ledger honest: completing a card logs a contribution for the
  // assignee; pulling it back out of Done removes that entry.
  if (becameDone && task.assigneeId) {
    await db.contribution.create({
      data: {
        userId: task.assigneeId,
        type: "TASK_COMPLETED",
        points: task.points,
        note: `Completed “${task.title}”`,
        taskId: task.id,
      },
    });
  }
  if (leftDone) {
    await db.contribution.deleteMany({
      where: { taskId: task.id, type: "TASK_COMPLETED" },
    });
  }

  revalidatePath("/board");
  revalidatePath("/dashboard");
  revalidatePath("/contributions");
}

// ---- Meetings & attendance --------------------------------------------------

export async function createMeeting(formData: FormData) {
  const session = await requireSession();
  const title = String(formData.get("title") ?? "").trim();
  const date = String(formData.get("date") ?? "");
  const rawTeamId = String(formData.get("teamId") ?? "");
  const teamId = rawTeamId === "ORG" ? null : rawTeamId;
  if (!title || !date) return;

  // Org-wide meetings are exec-only; team meetings need manage rights.
  if (teamId === null && session.role !== "EXEC") return;
  if (teamId !== null && !canManageTeam(session, teamId)) return;

  await db.meeting.create({
    data: { title, date: new Date(date), teamId, createdById: session.userId },
  });
  revalidatePath("/meetings");
}

export async function setAttendance(
  meetingId: string,
  userId: string,
  status: AttendanceStatus
) {
  const session = await requireSession();
  if (!ATTENDANCE_STATUSES.includes(status)) return;

  const meeting = await db.meeting.findUnique({ where: { id: meetingId } });
  if (!meeting) return;
  if (meeting.teamId === null && session.role !== "EXEC") return;
  if (meeting.teamId !== null && !canManageTeam(session, meeting.teamId)) return;

  await db.attendanceRecord.upsert({
    where: { meetingId_userId: { meetingId, userId } },
    create: { meetingId, userId, status },
    update: { status },
  });

  // Attendance (present or late) counts as a contribution; absent doesn't.
  const attended = status === "PRESENT" || status === "LATE";
  const existing = await db.contribution.findFirst({
    where: { meetingId, userId, type: "MEETING_ATTENDED" },
  });
  if (attended && !existing) {
    await db.contribution.create({
      data: {
        userId,
        type: "MEETING_ATTENDED",
        points: 1,
        note: `Attended “${meeting.title}”`,
        meetingId,
        createdAt: meeting.date,
      },
    });
  } else if (!attended && existing) {
    await db.contribution.delete({ where: { id: existing.id } });
  }

  revalidatePath(`/meetings/${meetingId}`);
  revalidatePath("/meetings");
  revalidatePath("/dashboard");
  revalidatePath("/contributions");
}

// ---- Manual contributions ---------------------------------------------------

export async function addManualContribution(formData: FormData) {
  const session = await requireSession();
  if (session.role === "MEMBER") return;

  const userId = String(formData.get("userId") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  const points = Math.max(1, Math.min(13, Number(formData.get("points") ?? 1)));
  if (!userId || !note) return;

  const target = await db.user.findUnique({ where: { id: userId } });
  if (!target) return;
  // Managers may only credit their own team.
  if (session.role === "MANAGER" && target.teamId !== session.teamId) return;

  await db.contribution.create({
    data: { userId, type: "MANUAL", points, note },
  });
  revalidatePath("/contributions");
  revalidatePath("/dashboard");
}
