import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';

import type { KnowledgeActivity } from '../../types/knowledge';

const DAY_MS = 86_400_000;
const WEEKDAY_LABELS = ['一', '', '三', '', '五', '', '日'];
const LEGEND_LEVELS = [0, 1, 2, 3, 4];
const KEY_MOVES: Record<string, number> = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 };

function makeCalendar(activity: KnowledgeActivity) {
  const start = Date.parse(activity.start);
  const days = Math.round((Date.parse(activity.end) - start) / DAY_MS) + 1;
  const offset = (new Date(start).getUTCDay() + 6) % 7;
  const counts = new Map(activity.days.map(({ date, count }) => [date, count]));
  const months: { title: string; column: number }[] = [];

  const cells = Array.from({ length: days }, (_, index) => {
    const day = new Date(start + index * DAY_MS);
    const date = day.toISOString().slice(0, 10);
    const column = Math.floor((index + offset) / 7) + 2;
    if ((index === 0 || day.getUTCDate() === 1) && column - (months.at(-1)?.column ?? -2) > 1) {
      months.push({ title: `${day.getUTCMonth() + 1}月`, column });
    }
    return { date, column, row: (index + offset) % 7 + 2, count: counts.get(date) ?? 0 };
  });

  return { cells, months, weeks: Math.ceil((days + offset) / 7) };
}

export function KnowledgeHeatmap({ activity }: { activity: KnowledgeActivity }) {
  const { cells, months, weeks } = useMemo(() => makeCalendar(activity), [activity]);
  const [selectedDate, setSelectedDate] = useState(activity.days.at(-1)?.date ?? activity.end);
  const scrollArea = useRef<HTMLDivElement>(null);
  const selected = cells.find(({ date }) => date === selectedDate);
  const creationCount = activity.days.reduce((total, day) => total + day.count, 0);

  useEffect(() => {
    const area = scrollArea.current;
    if (area) area.scrollLeft = area.scrollWidth - area.clientWidth;
  }, []);

  function navigateDay(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const move = KEY_MOVES[event.key];
    if (move === undefined) return;
    event.preventDefault();
    const next = cells[Math.min(cells.length - 1, Math.max(0, index + move))];
    if (!next) return;
    setSelectedDate(next.date);
    scrollArea.current?.querySelector<HTMLButtonElement>(`[data-day="${next.date}"]`)?.focus();
  }

  return (
    <section aria-labelledby="knowledge-activity" className="overview-paper flex min-w-0 flex-col">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="knowledge-activity" className="text-lg font-semibold tracking-tight">知识活动</h2>
          <p className="mt-1 text-sm text-muted-foreground">过去 365 天的知识创建记录</p>
        </div>
        <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
          {activity.days.length} 个活跃日
        </span>
      </div>
      <p className="my-5 text-sm text-muted-foreground"><strong className="mr-1.5 text-3xl font-semibold tabular-nums text-foreground">{creationCount}</strong> 条新增记录</p>

      <div ref={scrollArea} className="-mx-1 min-w-0 overflow-x-auto overscroll-x-contain px-1 pt-1 pb-2">
        <div
          role="group"
          aria-label="日历热力图。用方向键查看其他日期。"
          className="overview-calendar"
          style={{ gridTemplateColumns: `1.25rem repeat(${weeks}, var(--day-size))` }}
        >
          {months.map(({ title, column }) => (
            <span aria-hidden="true" key={column} className="overview-calendar-month" style={{ gridColumn: column, gridRow: 1 }}>{title}</span>
          ))}
          {WEEKDAY_LABELS.map((label, index) => (
            <span aria-hidden="true" className="overview-calendar-weekday" key={index} style={{ gridColumn: 1, gridRow: index + 2 }}>{label}</span>
          ))}
          {cells.map(({ date, row, column, count }, index) => (
            <button
              type="button"
              key={date}
              data-day={date}
              data-level={Math.min(count, 4)}
              title={`${date} · ${count} 条新增`}
              aria-label={`${date}，${count} 条新增记录`}
              aria-pressed={date === selectedDate}
              tabIndex={date === selectedDate ? 0 : -1}
              onClick={() => setSelectedDate(date)}
              onKeyDown={(event) => navigateDay(event, index)}
              className="overview-calendar-day"
              style={{ gridColumn: column, gridRow: row }}
            />
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border/75 pt-3 text-xs text-muted-foreground">
        <p aria-live="polite" className="tabular-nums">
          {selected && <><time dateTime={selected.date}>{selected.date}</time><span className="mx-2">·</span>{selected.count} 条新增</>}
        </p>
        <div className="flex items-center gap-1.5" aria-label="颜色越深，创建记录越多">
          <span>少</span>
          {LEGEND_LEVELS.map((level) => <span aria-hidden="true" className="overview-calendar-swatch" data-level={level} key={level} />)}
          <span>多</span>
        </div>
      </div>
    </section>
  );
}
