import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY } from 'd3-force';
import { select } from 'd3-selection';
import 'd3-transition';
import { zoom, zoomIdentity } from 'd3-zoom';

import type { GraphLink, GraphNode, GraphNodeKind, KnowledgeGraph } from '../../types/knowledge';

export const NODE_STYLES = {
  category: { title: '一级分类', color: '#a996ff', radius: 10 },
  subcategory: { title: '二级分类', color: '#66cbf5', radius: 7 },
  tag: { title: '标签', color: '#56dab4', radius: 6 },
  article: { title: '文章', color: '#ffc57c', radius: 3.5 },
} satisfies Record<GraphNodeKind, { title: string; color: string; radius: number }>;

export const EDGE_LABELS: Record<GraphLink['kind'], string> = {
  contains: '分类归属',
  tagged: '文章标签',
  related: '手动关联',
};

interface Point {
  x: number;
  y: number;
}

interface PositionedNode extends GraphNode, Point {
  degree: number;
  radius: number;
}

interface PositionedLink {
  source: PositionedNode;
  target: PositionedNode;
  kind: GraphLink['kind'];
}

interface GraphView {
  selected: string | null;
  visibleKinds: ReadonlySet<GraphNodeKind>;
}

export interface GraphRenderer {
  update: (view: GraphView) => void;
  fit: () => void;
  focus: (id: string) => void;
  zoomBy: (ratio: number) => void;
  destroy: () => void;
}

function layout(graph: KnowledgeGraph) {
  const degrees = new Map<string, number>();
  for (const { source, target } of graph.links) {
    degrees.set(source, (degrees.get(source) ?? 0) + 1);
    degrees.set(target, (degrees.get(target) ?? 0) + 1);
  }
  const categories = graph.nodes.filter(({ kind }) => kind === 'category');
  const anchors = new Map(categories.map(({ id }, index) => {
    const angle = index * Math.PI * 2 / categories.length - Math.PI / 2;
    return [id, { x: Math.cos(angle) * 430, y: Math.sin(angle) * 205 }];
  }));
  const nodes: PositionedNode[] = graph.nodes.map((node, index) => {
    const anchor = anchors.get(node.group ?? '') ?? { x: 0, y: 0 };
    const angle = index * Math.PI * (3 - Math.sqrt(5));
    const degree = degrees.get(node.id) ?? 0;
    return {
      ...node,
      degree,
      radius: NODE_STYLES[node.kind].radius + Math.min(8, Math.sqrt(degree) * 0.85),
      x: anchor.x + Math.cos(angle) * 70,
      y: anchor.y + Math.sin(angle) * 70,
    };
  });
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const links: PositionedLink[] = [];
  for (const { source, target, kind } of graph.links) {
    const from = byId.get(source);
    const to = byId.get(target);
    if (from && to) links.push({ source: from, target: to, kind });
  }
  const anchorStrength = (node: PositionedNode) => node.kind === 'category' ? 0.85 : node.group ? 0.11 : 0.025;
  forceSimulation(nodes)
    .stop()
    .force('link', forceLink<PositionedNode, PositionedLink>(links)
      .distance(({ kind, source }) => kind === 'tagged' ? 135 : source.kind === 'category' ? 114 : 57)
      .strength(({ kind }) => kind === 'tagged' ? 0.14 : kind === 'related' ? 0.19 : 0.6))
    .force('charge', forceManyBody<PositionedNode>().strength((node) => node.kind === 'category' ? -245 : -76))
    .force('collide', forceCollide<PositionedNode>().radius((node) => node.radius + 6))
    .force('x', forceX<PositionedNode>((node) => anchors.get(node.group ?? '')?.x ?? 0).strength(anchorStrength))
    .force('y', forceY<PositionedNode>((node) => anchors.get(node.group ?? '')?.y ?? 0).strength(anchorStrength))
    .tick(nodes.length > 650 ? 105 : 175);
  return { nodes, links, byId };
}

export function createGraphRenderer(
  canvas: HTMLCanvasElement,
  graph: KnowledgeGraph,
  onSelect: (id: string | null) => void,
): GraphRenderer | null {
  const context = canvas.getContext('2d');
  if (!context) return null;

  const { nodes, links, byId } = layout(graph);
  const bounds = nodes.reduce((box, node) => ({
    left: Math.min(box.left, node.x - node.radius),
    right: Math.max(box.right, node.x + node.radius),
    top: Math.min(box.top, node.y - node.radius),
    bottom: Math.max(box.bottom, node.y + node.radius),
  }), { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity });

  let view: GraphView = { selected: null, visibleKinds: new Set(Object.keys(NODE_STYLES) as GraphNodeKind[]) };
  let hover: string | null = null;
  let transform = zoomIdentity;
  let frame = 0;
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let overviewScale = 1;

  const selection = select(canvas);
  const zoomBehavior = zoom<HTMLCanvasElement, unknown>()
    .scaleExtent([0.06, 7])
    .on('zoom', (event) => {
      transform = event.transform;
      schedule();
    });
  selection.call(zoomBehavior).on('dblclick.zoom', null);

  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function render() {
    frame = 0;
    if (!context) return;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.clearRect(0, 0, width, height);

    const active = hover ?? view.selected;
    const neighborhood = new Set<string>();
    if (active) neighborhood.add(active);

    for (const link of links) {
      if (!view.visibleKinds.has(link.source.kind) || !view.visibleKinds.has(link.target.kind)) continue;
      const nearby = link.source.id === active || link.target.id === active;
      if (nearby) {
        neighborhood.add(link.source.id);
        neighborhood.add(link.target.id);
      }
      const x1 = transform.applyX(link.source.x);
      const y1 = transform.applyY(link.source.y);
      const x2 = transform.applyX(link.target.x);
      const y2 = transform.applyY(link.target.y);
      context.beginPath();
      context.moveTo(x1, y1);
      if (link.kind === 'contains') {
        context.lineTo(x2, y2);
      } else {
        context.quadraticCurveTo((x1 + x2) / 2 - (y2 - y1) * 0.09, (y1 + y2) / 2 + (x2 - x1) * 0.09, x2, y2);
      }
      context.strokeStyle = nearby ? (link.kind === 'related' ? '#ffb275' : '#a69cfd')
        : active ? '#53648525' : link.kind === 'tagged' ? '#7dd8bc2e' : link.kind === 'related' ? '#f8bc7070' : '#8c9ee14a';
      context.lineWidth = nearby ? 1.7 : link.kind === 'related' ? 1.1 : 0.8;
      context.stroke();
    }

    const labels: { node: PositionedNode; x: number; y: number; radius: number; priority: number }[] = [];
    const detail = transform.k / overviewScale;
    for (const node of nodes) {
      if (!view.visibleKinds.has(node.kind)) continue;
      const x = transform.applyX(node.x);
      const y = transform.applyY(node.y);
      const isActive = node.id === active;
      const inFocus = !active || neighborhood.has(node.id);
      const radius = Math.max(node.kind === 'article' ? 2.5 : 4.5, Math.min(24, node.radius * transform.k));
      const color = NODE_STYLES[node.kind].color;
      context.globalAlpha = inFocus ? 1 : 0.27;
      context.beginPath();
      context.arc(x, y, radius + (node.kind === 'article' ? 3 : 7), 0, Math.PI * 2);
      context.fillStyle = color + (isActive ? '3d' : '17');
      context.fill();
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fillStyle = color;
      context.fill();
      if (isActive) {
        context.strokeStyle = '#f5f3ff';
        context.lineWidth = 1.5;
        context.stroke();
      }
      context.globalAlpha = 1;

      const priority = isActive ? 10000 : active && inFocus ? 100 + node.degree
        : !inFocus ? 0 : node.kind === 'category' ? 300 + node.degree
          : node.kind === 'subcategory' || node.kind === 'tag' ? node.degree + (detail > 1.5 ? 10 : 0)
            : detail > 2.2 ? 5 : 0;
      if (priority >= 5) labels.push({ node, x, y, radius, priority });
    }

    const placed: { x: number; y: number; w: number; h: number }[] = [];
    for (const { node, x, y, radius } of labels.sort((left, right) => right.priority - left.priority)) {
      const strong = node.kind === 'category' || node.id === active;
      context.font = strong ? '600 13px system-ui' : '500 11px system-ui';
      const text = node.label.length > 25 && node.id !== active ? node.label.slice(0, 24) + '…' : node.label;
      const w = Math.min(width - 12, context.measureText(text).width + 10);
      const box = { x: Math.max(6, Math.min(width - w - 6, x - w / 2)), y: y + radius + 4, w, h: 19 };
      if (x < -10 || x > width + 10 || box.y < 2 || box.y + box.h > height - 2) continue;
      if (placed.some((other) => box.x < other.x + other.w && box.x + box.w > other.x
        && box.y < other.y + other.h && box.y + box.h > other.y)) continue;
      placed.push(box);
      context.beginPath();
      context.roundRect(box.x, box.y, box.w, box.h, 4);
      context.fillStyle = '#141b2bea';
      context.fill();
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillStyle = strong ? '#f0edff' : '#c2ccdf';
      context.fillText(text, box.x + box.w / 2, box.y + box.h / 2 + 0.5, box.w - 8);
    }
  }

  function fit() {
    if (!nodes.length || !width || !height) return;
    const gutter = width < 550 ? 32 : 88;
    const scale = Math.max(0.06, Math.min(
      1.8,
      (width - gutter) / Math.max(1, bounds.right - bounds.left),
      (height - gutter) / Math.max(1, bounds.bottom - bounds.top),
    ));
    overviewScale = scale;
    selection.call(zoomBehavior.transform, zoomIdentity
      .translate(width / 2, height / 2).scale(scale)
      .translate(-(bounds.left + bounds.right) / 2, -(bounds.top + bounds.bottom) / 2));
  }

  function resize() {
    const nextWidth = canvas.clientWidth;
    const nextHeight = canvas.clientHeight;
    if (!nextWidth || !nextHeight) return;
    const oldWidth = width;
    const oldHeight = height;
    width = nextWidth;
    height = nextHeight;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    if (!oldWidth || !oldHeight) fit();
    else selection.call(zoomBehavior.transform, zoomIdentity
      .translate(transform.x + (width - oldWidth) / 2, transform.y + (height - oldHeight) / 2).scale(transform.k));
  }

  function hit(event: MouseEvent) {
    const rect = canvas.getBoundingClientRect();
    let closest: PositionedNode | undefined;
    let closestDistance = Infinity;
    for (const node of nodes) {
      if (!view.visibleKinds.has(node.kind)) continue;
      const distance = Math.hypot(transform.applyX(node.x) - (event.clientX - rect.left),
        transform.applyY(node.y) - (event.clientY - rect.top));
      if (distance < Math.max(7, Math.min(24, node.radius * transform.k) + 4) && distance < closestDistance) {
        closest = node;
        closestDistance = distance;
      }
    }
    return closest?.id ?? null;
  }

  function zoomBy(ratio: number) {
    selection.call(zoomBehavior.scaleBy, ratio);
  }

  selection.on('mousemove.graph', (event: MouseEvent) => {
    const id = hit(event);
    if (id !== hover) {
      hover = id;
      canvas.style.cursor = hover ? 'pointer' : '';
      schedule();
    }
  }).on('mouseleave.graph', () => {
    hover = null;
    canvas.style.cursor = '';
    schedule();
  }).on('click.graph', (event: MouseEvent) => onSelect(hit(event)))
    .on('keydown.graph', (event: KeyboardEvent) => {
      const offsets: Record<string, [number, number]> = {
        ArrowLeft: [45, 0], ArrowRight: [-45, 0], ArrowUp: [0, 45], ArrowDown: [0, -45],
      };
      const offset = offsets[event.key];
      if (offset) selection.call(zoomBehavior.translateBy, offset[0] / transform.k, offset[1] / transform.k);
      else if (event.key === '+' || event.key === '=') zoomBy(1.25);
      else if (event.key === '-') zoomBy(0.8);
      else if (event.key === '0') fit();
      else return;
      event.preventDefault();
    });

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  return {
    update(next) {
      view = next;
      const hovered = hover ? byId.get(hover) : undefined;
      if (hovered && !view.visibleKinds.has(hovered.kind)) {
        hover = null;
        canvas.style.cursor = '';
      }
      schedule();
    },
    focus(id) {
      const node = byId.get(id);
      if (!node) return;
      hover = null;
      const scale = Math.max(transform.k, Math.min(1.5, overviewScale * 1.6));
      selection.call(zoomBehavior.transform, zoomIdentity.translate(width / 2, height / 2).scale(scale).translate(-node.x, -node.y));
    },
    fit,
    zoomBy,
    destroy() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      selection.on('.zoom', null).on('.graph', null);
    },
  };
}
