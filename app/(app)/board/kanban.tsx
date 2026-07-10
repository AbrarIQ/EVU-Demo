"use client";

import { useOptimistic, useTransition, useState } from "react";
import { moveTask } from "../actions";
import {
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  type TaskStatus,
} from "@/lib/constants";

export type Card = {
  id: string;
  title: string;
  status: string;
  points: number;
  assigneeName: string | null;
};

const COLUMN_ACCENT: Record<TaskStatus, string> = {
  BACKLOG: "var(--ink-muted)",
  IN_PROGRESS: "var(--series-1)",
  REVIEW: "var(--series-3)",
  DONE: "var(--series-2)",
};

export function KanbanBoard({
  tasks,
  canEdit,
}: {
  tasks: Card[];
  canEdit: boolean;
}) {
  const [, startTransition] = useTransition();
  const [optimisticTasks, applyMove] = useOptimistic(
    tasks,
    (state, move: { id: string; status: TaskStatus }) =>
      state.map((t) => (t.id === move.id ? { ...t, status: move.status } : t))
  );
  const [dragOver, setDragOver] = useState<TaskStatus | null>(null);

  function handleDrop(e: React.DragEvent, status: TaskStatus) {
    e.preventDefault();
    setDragOver(null);
    const id = e.dataTransfer.getData("text/task-id");
    if (!id) return;
    startTransition(async () => {
      applyMove({ id, status });
      await moveTask(id, status);
    });
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {TASK_STATUSES.map((status) => {
        const cards = optimisticTasks.filter((t) => t.status === status);
        return (
          <div
            key={status}
            onDragOver={(e) => {
              if (!canEdit) return;
              e.preventDefault();
              setDragOver(status);
            }}
            onDragLeave={() => setDragOver((s) => (s === status ? null : s))}
            onDrop={(e) => canEdit && handleDrop(e, status)}
            className={`rounded-xl border bg-surface p-2 transition-colors ${
              dragOver === status
                ? "border-[var(--series-1)]"
                : "border-hairline"
            }`}
          >
            <div className="mb-2 flex items-center gap-2 px-1 pt-1">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ background: COLUMN_ACCENT[status] }}
                aria-hidden
              />
              <h2 className="text-sm font-semibold">
                {TASK_STATUS_LABELS[status]}
              </h2>
              <span className="ml-auto rounded-full bg-background px-2 py-0.5 text-xs text-ink-muted">
                {cards.length}
              </span>
            </div>

            <div className="flex min-h-24 flex-col gap-2">
              {cards.map((card) => (
                <article
                  key={card.id}
                  draggable={canEdit}
                  onDragStart={(e) =>
                    e.dataTransfer.setData("text/task-id", card.id)
                  }
                  className={`rounded-lg border border-hairline bg-white p-3 shadow-sm ${
                    canEdit ? "cursor-grab active:cursor-grabbing" : ""
                  }`}
                >
                  <p className="text-sm font-medium leading-snug">{card.title}</p>
                  <div className="mt-2 flex items-center justify-between text-xs text-ink-muted">
                    <span>{card.assigneeName ?? "Unassigned"}</span>
                    <span className="rounded-full bg-background px-2 py-0.5 font-medium">
                      {card.points} pt{card.points === 1 ? "" : "s"}
                    </span>
                  </div>
                  {canEdit && (
                    <MoveMenu card={card} onMove={(s) =>
                      startTransition(async () => {
                        applyMove({ id: card.id, status: s });
                        await moveTask(card.id, s);
                      })
                    } />
                  )}
                </article>
              ))}
              {cards.length === 0 && (
                <p className="px-1 py-3 text-center text-xs text-ink-muted">
                  No cards
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Keyboard/touch fallback so drag-and-drop is never the only way to move a card. */
function MoveMenu({
  card,
  onMove,
}: {
  card: Card;
  onMove: (s: TaskStatus) => void;
}) {
  return (
    <div className="mt-2 flex gap-1">
      {TASK_STATUSES.filter((s) => s !== card.status).map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onMove(s)}
          className="rounded border border-hairline px-1.5 py-0.5 text-[10px] text-ink-secondary hover:bg-background"
          title={`Move to ${TASK_STATUS_LABELS[s]}`}
        >
          → {TASK_STATUS_LABELS[s]}
        </button>
      ))}
    </div>
  );
}
