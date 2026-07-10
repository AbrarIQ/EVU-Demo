"use client";

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

export type Slice = { name: string; value: number; color: string };

const INK = { primary: "#0b0b0b", secondary: "#52514e", muted: "#898781" };

function ChartTooltip({
  active,
  payload,
  total,
  unit,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; payload: Slice }>;
  total: number;
  unit: string;
}) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  const pct = total > 0 ? Math.round((p.value / total) * 100) : 0;
  return (
    <div className="rounded-lg border border-hairline bg-white px-3 py-2 text-xs shadow-md">
      <div className="flex items-center gap-1.5 font-medium">
        <span
          className="h-2 w-2 rounded-full"
          style={{ background: p.payload.color }}
        />
        {p.name}
      </div>
      <div className="mt-0.5 text-ink-secondary">
        {p.value} {unit} · {pct}%
      </div>
    </div>
  );
}

/**
 * Donut (pie) with a 2px surface gap between slices, hover tooltip, and a
 * value legend beside it — identity is never carried by color alone.
 */
export function DonutChart({ data, unit }: { data: Slice[]; unit: string }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="h-52 w-52 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="55%"
              outerRadius="95%"
              stroke="#fcfcfb"
              strokeWidth={2}
              isAnimationActive={false}
            >
              {data.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Pie>
            <Tooltip
              content={<ChartTooltip total={total} unit={unit} />}
            />
            <text
              x="50%"
              y="47%"
              textAnchor="middle"
              style={{ fontSize: 22, fontWeight: 600, fill: INK.primary }}
            >
              {total}
            </text>
            <text
              x="50%"
              y="58%"
              textAnchor="middle"
              style={{ fontSize: 11, fill: INK.muted }}
            >
              {unit}
            </text>
          </PieChart>
        </ResponsiveContainer>
      </div>

      <ul className="min-w-40 flex-1 space-y-1.5 text-sm">
        {data.map((d) => {
          const pct = total > 0 ? Math.round((d.value / total) * 100) : 0;
          return (
            <li key={d.name} className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ background: d.color }}
                aria-hidden
              />
              <span className="min-w-0 flex-1 truncate">{d.name}</span>
              <span className="tabular-nums text-ink-secondary">
                {d.value} · {pct}%
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Single-hue horizontal bar list for attendance rates (magnitude, one hue). */
export function RateBarList({
  data,
}: {
  data: Array<{ name: string; pct: number }>;
}) {
  return (
    <ul className="space-y-2">
      {data.map((d) => (
        <li key={d.name} className="flex items-center gap-2 text-sm">
          <span className="w-28 shrink-0 truncate">{d.name}</span>
          <div className="h-3 flex-1 overflow-hidden rounded-sm bg-background">
            <div
              className="h-full rounded-r-sm"
              style={{ width: `${d.pct}%`, background: "#2a78d6" }}
            />
          </div>
          <span className="w-10 shrink-0 text-right tabular-nums text-ink-secondary">
            {d.pct}%
          </span>
        </li>
      ))}
    </ul>
  );
}
