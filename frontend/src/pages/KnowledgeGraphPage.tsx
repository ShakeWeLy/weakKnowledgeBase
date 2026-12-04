import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowDownRight, ArrowUpRight, Maximize, Minus, Network, Plus, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';

import { fetchKnowledgeGraph } from '../api/knowledge';
import { EmptyBlock, ErrorBlock, LoadingBlock } from '../components/common/StateBlock';
import { createGraphRenderer, EDGE_LABELS, NODE_STYLES, type GraphRenderer } from '../components/graph/graphRenderer';
import { useAsyncResource } from '../hooks/useAsyncResource';
import { cn } from '../lib/utils';
import type { GraphNode, GraphNodeKind, KnowledgeGraph } from '../types/knowledge';
import './knowledge-graph.css';

const KINDS: GraphNodeKind[] = ['article', 'category', 'subcategory', 'tag'];
const VIEW_CONTROLS = [
  { label: '缩小', Icon: Minus, ratio: 0.8 },
  { label: '放大', Icon: Plus, ratio: 1.25 },
  { label: '查看全图', Icon: Maximize, ratio: null },
];

function NodeDot({ kind }: { kind: GraphNodeKind }) {
  return <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: NODE_STYLES[kind].color }} />;
}

function NodeRow({ node, detail, onSelect }: {
  node: GraphNode;
  detail?: string;
  onSelect: (id: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(node.id)}
      className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left text-sm hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-violet-300"
    >
      <NodeDot kind={node.kind} />
      <span className="min-w-0 flex-1 truncate text-slate-100" title={node.label}>{node.label}</span>
      {detail && <span className="shrink-0 text-xs text-slate-400">{detail}</span>}
      <ArrowDownRight className="size-3.5 shrink-0 text-slate-500" aria-hidden="true" />
    </button>
  );
}

function GraphExplorer({ graph }: { graph: KnowledgeGraph }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [visibleKinds, setVisibleKinds] = useState<ReadonlySet<GraphNodeKind>>(() => new Set(KINDS));
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<GraphRenderer | null>(null);
  const nodesById = useMemo(() => new Map(graph.nodes.map((node) => [node.id, node])), [graph]);
  const categories = graph.nodes.filter((node) => node.kind === 'category');
  const counts = graph.nodes.reduce<Record<GraphNodeKind, number>>((value, node) => {
    value[node.kind] += 1;
    return value;
  }, { article: 0, category: 0, subcategory: 0, tag: 0 });
  const selectedNode = selected ? nodesById.get(selected) : undefined;
  const related = selected ? graph.links.flatMap((link) => {
    const id = link.source === selected ? link.target : link.target === selected ? link.source : null;
    const node = id ? nodesById.get(id) : undefined;
    return node ? [{ node, kind: link.kind }] : [];
  }).sort((a, b) => Number(b.kind === 'related') - Number(a.kind === 'related')
    || a.node.label.localeCompare(b.node.label, 'zh-Hans-CN')) : [];
  const needle = query.trim().toLocaleLowerCase();
  const matches = needle ? graph.nodes.filter(({ label }) => label.toLocaleLowerCase().includes(needle))
    .sort((a, b) => Number(b.label.toLocaleLowerCase().startsWith(needle)) - Number(a.label.toLocaleLowerCase().startsWith(needle)))
    .slice(0, 8) : [];

  const selectNode = useCallback((id: string | null) => {
    setSelected(id);
    if (id) {
      const node = nodesById.get(id);
      if (node) setVisibleKinds((current) => current.has(node.kind) ? current : new Set([...current, node.kind]));
      renderer.current?.focus(id);
    }
  }, [nodesById]);

  useEffect(() => {
    if (!canvas.current) return;
    const graphRenderer = createGraphRenderer(canvas.current, graph, selectNode);
    renderer.current = graphRenderer;
    return () => {
      graphRenderer?.destroy();
      renderer.current = null;
    };
  }, [graph, selectNode]);

  useEffect(() => {
    renderer.current?.update({ selected, visibleKinds });
  }, [selected, visibleKinds]);

  function toggleKind(kind: GraphNodeKind) {
    const next = new Set(visibleKinds);
    if (next.has(kind)) {
      if (next.size === 1) return;
      next.delete(kind);
      if (selectedNode?.kind === kind) setSelected(null);
    } else {
      next.add(kind);
    }
    setVisibleKinds(next);
  }

  function chooseMatch(id: string) {
    selectNode(id);
    setQuery('');
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (matches[0]) chooseMatch(matches[0].id);
  }

  function changeView(ratio: number | null) {
    if (ratio === null) {
      setSelected(null);
      renderer.current?.fit();
    } else {
      renderer.current?.zoomBy(ratio);
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#101725] text-slate-100 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
        <p className="flex items-center gap-2 text-sm text-slate-300">
          <span className="size-1.5 rounded-full bg-emerald-300" aria-hidden="true" />
          {graph.nodes.length} 个节点 <span className="text-slate-500" aria-hidden="true">/</span> {graph.links.length} 条连接
        </p>
        <form role="search" aria-label="图谱节点搜索" onSubmit={submitSearch} className="relative z-20 w-full sm:w-72">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label="搜索节点"
            placeholder="搜索文章、分类或标签"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && query) {
                event.preventDefault();
                setQuery('');
              }
            }}
            className="h-10 w-full rounded-lg border border-white/12 bg-[#171f30] pr-3 pl-9 text-sm text-slate-50 placeholder:text-slate-400 focus:border-violet-300 focus:outline-none"
          />
          {needle && (
            <div className="absolute top-full right-0 left-0 mt-2 rounded-lg border border-white/15 bg-[#192337] p-1.5 shadow-xl">
              {matches.length ? matches.map((node) => (
                <NodeRow key={node.id} node={node} detail={NODE_STYLES[node.kind].title} onSelect={chooseMatch} />
              )) : <p className="px-2 py-2 text-sm text-slate-300">没有找到匹配的节点</p>}
            </div>
          )}
        </form>
      </div>

      <div className="grid min-w-0 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="knowledge-graph-stage relative min-w-0 overflow-hidden">
          <canvas
            ref={canvas}
            tabIndex={0}
            aria-label="知识图谱画布。方向键平移，加减键缩放，数字 0 查看全图。也可以搜索并选择节点。"
            className="block size-full cursor-grab touch-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-violet-300 active:cursor-grabbing"
          />
          <div role="group" aria-label="图谱缩放" className="absolute right-3 bottom-3 flex gap-1 rounded-lg border border-white/15 bg-[#151e30] p-1 shadow-lg sm:right-4 sm:bottom-4">
            {VIEW_CONTROLS.map(({ label, Icon, ratio }) => (
              <button
                type="button"
                key={label}
                title={label}
                aria-label={label}
                onClick={() => changeView(ratio)}
                className="grid size-9 place-items-center rounded-md text-slate-200 hover:bg-violet-300/15 focus-visible:outline-2 focus-visible:outline-violet-300"
              >
                <Icon aria-hidden="true" className="size-4" />
              </button>
            ))}
          </div>
        </div>

        <aside className="min-w-0 divide-y divide-white/10 border-t border-white/10 bg-[#131c2b] lg:border-t-0 lg:border-l">
          <section className="p-4">
            <h2 className="mb-3 text-sm font-semibold">节点类型</h2>
            <div className="grid grid-cols-2 gap-2">
              {KINDS.map((kind) => (
                <button
                  type="button"
                  key={kind}
                  aria-pressed={visibleKinds.has(kind)}
                  disabled={visibleKinds.has(kind) && visibleKinds.size === 1}
                  onClick={() => toggleKind(kind)}
                  className={cn('flex min-w-0 items-center gap-2 rounded-md border px-2 py-2 text-xs focus-visible:outline-2 focus-visible:outline-violet-300',
                    visibleKinds.has(kind) ? 'border-white/12 bg-white/5 text-slate-100' : 'border-transparent text-slate-400')}
                >
                  <NodeDot kind={kind} />
                  {NODE_STYLES[kind].title}
                  <span className="ml-auto tabular-nums text-slate-400">{counts[kind]}</span>
                </button>
              ))}
            </div>
          </section>

          {selectedNode ? (
            <section className="min-w-0 p-4" aria-label="节点详情">
              <div className="mb-2 flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center gap-2 text-xs text-slate-400">
                    <NodeDot kind={selectedNode.kind} />
                    {NODE_STYLES[selectedNode.kind].title}
                  </div>
                  <h2 className="font-semibold wrap-anywhere">{selectedNode.label}</h2>
                </div>
                <button type="button" aria-label="清除选中节点" onClick={() => setSelected(null)} className="grid size-7 shrink-0 place-items-center rounded text-slate-400 hover:bg-white/10 hover:text-white">
                  <X aria-hidden="true" className="size-4" />
                </button>
              </div>
              {selectedNode.entry_id && (
                <Link to={`/knowledge/${encodeURIComponent(selectedNode.entry_id)}`} className="mb-3 inline-flex items-center gap-1 text-sm text-violet-200 hover:underline">
                  阅读文章 <ArrowUpRight aria-hidden="true" className="size-3.5" />
                </Link>
              )}
              <h3 className="mb-1 text-xs font-medium text-slate-400">{related.length} 条直接连接</h3>
              <div className="max-h-64 overflow-y-auto overscroll-contain">
                {related.map(({ node, kind }) => (
                  <NodeRow key={`${node.id}:${kind}`} node={node} detail={EDGE_LABELS[kind]} onSelect={selectNode} />
                ))}
              </div>
            </section>
          ) : (
            <section className="p-4">
              <h2 className="mb-2 text-sm font-semibold">浏览分类</h2>
              <div className="max-h-72 overflow-y-auto overscroll-contain">
                {categories.map((node) => <NodeRow key={node.id} node={node} onSelect={selectNode} />)}
              </div>
            </section>
          )}
        </aside>
      </div>
      <p className="border-t border-white/10 px-4 py-2.5 text-xs leading-relaxed text-slate-400 sm:px-5">
        拖动留白平移，滚轮或双指缩放。点击节点查看直接连接。
      </p>
    </div>
  );
}

export default function KnowledgeGraphPage() {
  const [reloadKey, setReloadKey] = useState(0);
  const graph = useAsyncResource(fetchKnowledgeGraph, reloadKey);

  return (
    <div className="mx-auto w-full min-w-0 max-w-[100rem] px-4 py-5 sm:px-6 sm:py-6">
      <header className="mb-4 flex items-center gap-3">
        <div aria-hidden="true" className="grid size-10 place-items-center rounded-xl bg-violet-100 text-violet-700">
          <Network className="size-5" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">知识图谱</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">从文章、分类和标签探索知识库里的连接。</p>
        </div>
      </header>
      {graph.status === 'loading' && <LoadingBlock label="加载图谱…" />}
      {graph.status === 'error' && <ErrorBlock message={graph.message} onRetry={() => setReloadKey((value) => value + 1)} />}
      {graph.status === 'ready' && (graph.data.nodes.length
        ? <GraphExplorer graph={graph.data} />
        : <EmptyBlock title="还没有可展示的节点" description="同步博客后，图谱会显示已索引的文章和关联。" />)}
    </div>
  );
}
