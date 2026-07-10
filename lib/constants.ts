export const ROLES = ["MEMBER", "MANAGER", "EXEC"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  MEMBER: "Member",
  MANAGER: "Manager",
  EXEC: "C-Suite",
};

export const TASK_STATUSES = ["BACKLOG", "IN_PROGRESS", "REVIEW", "DONE"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  BACKLOG: "Backlog",
  IN_PROGRESS: "In Progress",
  REVIEW: "Review",
  DONE: "Done",
};

export const ATTENDANCE_STATUSES = ["PRESENT", "LATE", "ABSENT", "EXCUSED"] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export const CONTRIBUTION_TYPES = ["TASK_COMPLETED", "MEETING_ATTENDED", "MANUAL"] as const;
export type ContributionType = (typeof CONTRIBUTION_TYPES)[number];

export const CONTRIBUTION_TYPE_LABELS: Record<ContributionType, string> = {
  TASK_COMPLETED: "Task completed",
  MEETING_ATTENDED: "Meeting attended",
  MANUAL: "Logged manually",
};
