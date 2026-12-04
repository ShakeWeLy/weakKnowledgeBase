import { useState } from 'react';
import { ArrowRight, ArrowUpRight, BookOpenText, BriefcaseBusiness, CalendarDays, Files } from 'lucide-react';
import { Link } from 'react-router-dom';

import { fetchKnowledgeOverview } from '../api/knowledge';
import { ErrorBlock, LoadingBlock } from '../components/common/StateBlock';
import { KnowledgeHeatmap } from '../components/overview/KnowledgeHeatmap';
import { useAsyncResource } from '../hooks/useAsyncResource';
import { categoryLabel, NO_CATEGORY } from '../lib/knowledge';
import type { KnowledgeOverview, OverviewEntry } from '../types/knowledge';
import './knowledge-overview.css';

const NUMBER = new Intl.NumberFormat('zh-CN');
const PERCENT = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 1 });

const METRICS = [
  { key: 'total_knowledge', title: '知识条目', note: '当前知识库收录', icon: Files, tone: 'rose' },
  { key: 'blog_posts', title: '博客文章', note: '已同步的 Markdown', icon: BookOpenText, tone: 'violet' },
  { key: 'projects', title: '项目', note: '项目分类及项目类型', icon: BriefcaseBusiness, tone: 'amber' },
  { key: 'learning_days', title: '学习记录天数', note: '按知识创建日期去重', icon: CalendarDays, tone: 'teal' },
] as const;

const CATEGORY_COLORS: Record<string, string> = {
  'AI & ML': '#f491b8',
  Engineering: '#a99cf4',
  'Medical AI': '#6bd1c9',
  Personal: '#f3b780',
  Project: '#e78cae',
  Research: '#92bafa',
};

function Distribution({ distribution, total }: {
  distribution: KnowledgeOverview['distribution'];
  total: number;
}) {
  return (
    <section aria-labelledby="knowledge-distribution" className="overview-distribution min-w-0">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="knowledge-distribution" className="text-lg font-semibold tracking-tight">知识分布</h2>
        <span className="text-xs text-[#dac8d2]">{distribution.filter(({ value }) => value !== null).length} 个分类</span>
      </div>
      {distribution.length ? (
        <div className="space-y-0.5">
          {distribution.map(({ value, count }) => {
            const share = count / total;
            const color = (value ? CATEGORY_COLORS[value] : null) ?? '#b6a6ba';
            return (
              <Link
                key={value ?? NO_CATEGORY}
                to={`/knowledge?${new URLSearchParams({ category: value ?? NO_CATEGORY })}`}
                className="overview-distribution-row group block rounded-lg px-2.5 py-1.5 transition-colors hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-pink-200"
              >
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="flex min-w-0 items-center gap-2 font-medium">
                    <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                    <span className="truncate">{categoryLabel(value)}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2 text-xs tabular-nums text-[#ddcbd6]">
                    <span>{NUMBER.format(count)} 条</span><span className="w-12 text-right">{PERCENT.format(share)}</span>
                    <ArrowUpRight aria-hidden="true" className="size-3.5 text-[#c3a8bb] group-hover:text-white" />
                  </span>
                </div>
                <div className="overview-distribution-track mt-1.5" aria-hidden="true">
                  <span style={{ width: `${share * 100}%`, backgroundColor: color }} />
                </div>
              </Link>
            );
          })}
        </div>
      ) : <p className="py-10 text-sm text-[#dac8d2]">同步博客后会显示实际分类分布。</p>}
    </section>
  );
}

function RecentList({ title, description, entries, empty }: {
  title: string;
  description: string;
  entries: OverviewEntry[];
  empty: string;
}) {
  return (
    <section className="overview-paper min-w-0">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      {entries.length ? (
        <ul className="mt-3 divide-y divide-border/70">
          {entries.map((entry) => (
            <li key={entry.id}>
              <Link
                to={`/knowledge/${encodeURIComponent(entry.id)}`}
                className="group grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-md py-2.5 hover:text-accent focus-visible:outline-2 focus-visible:outline-ring"
                title={entry.title}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{entry.title}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">{categoryLabel(entry.category)}</p>
                </div>
                <div className="flex items-center gap-1.5 text-xs tabular-nums text-muted-foreground">
                  <time dateTime={entry.date}>{entry.date}</time>
                  <ArrowUpRight aria-hidden="true" className="size-3.5 transition-colors group-hover:text-accent" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="mt-6 text-sm text-muted-foreground">{empty}</p>}
    </section>
  );
}

export default function KnowledgeOverviewPage() {
  const [reloadKey, setReloadKey] = useState(0);
  const overview = useAsyncResource(fetchKnowledgeOverview, reloadKey);

  return (
    <div className="knowledge-overview mx-auto w-full min-w-0 max-w-[94rem] px-4 py-6 sm:px-6 lg:px-8">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">知识总览</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">知识积累方向与近期记录</p>
        </div>
        <Link
          to="/knowledge"
          className="inline-flex items-center gap-2 rounded-lg border bg-card px-3.5 py-2 text-sm font-medium shadow-xs hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring"
        >
          浏览知识 <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </header>
      {overview.status === 'loading' && <LoadingBlock label="加载知识总览…" />}
      {overview.status === 'error' && <ErrorBlock message={overview.message} onRetry={() => setReloadKey((key) => key + 1)} />}
      {overview.status === 'ready' && (
        <div className="space-y-4">
          <dl className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4">
            {METRICS.map(({ key, title, note, icon: Icon, tone }) => (
              <div className="overview-metric min-w-0" key={key}>
                <dt className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <span className="overview-metric-icon" data-tone={tone}><Icon className="size-4" aria-hidden="true" /></span>
                  {title}
                </dt>
                <dd className="mt-2">
                  <span className="block text-3xl font-semibold tabular-nums">{NUMBER.format(overview.data[key])}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{note}</span>
                </dd>
              </div>
            ))}
          </dl>
          <div className="overview-chart-layout grid min-w-0 gap-4">
            <Distribution distribution={overview.data.distribution} total={overview.data.total_knowledge} />
            <KnowledgeHeatmap activity={overview.data.activity} />
          </div>
          <div className="grid min-w-0 gap-4 md:grid-cols-2">
            <RecentList title="最近记录" description="按知识创建日期排序" entries={overview.data.recent_created} empty="还没有带创建日期的记录。" />
            <RecentList title="最近更新" description="按源文件修改时间排序" entries={overview.data.recent_updated} empty="还没有带修改时间的记录。" />
          </div>
        </div>
      )}
    </div>
  );
}
