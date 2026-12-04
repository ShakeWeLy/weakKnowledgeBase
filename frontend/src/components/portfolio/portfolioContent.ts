import { fetchEntryPage } from '../../api/knowledge';

const GITHUB_OWNER = 'https://github.com/ShakeWeLy';
export const GITHUB_PROFILE = GITHUB_OWNER;

export const PROJECTS = [
  {
    id: 'model-zoo', topic: 'Computer Vision', title: 'YOLO Lightweight Detection',
    repository: 'weakModelZoo',
    description: '基于 YOLOv5s 研究轻量化小目标检测。替换下采样与瓶颈模块，结合消融、特征图分析和推理测量，比较模型精度、参数量与实际延迟。',
    stack: ['YOLOv5', 'PyTorch', '消融实验'],
  },
  {
    id: 'weakagent', topic: 'Agent Infrastructure', title: 'WeakAgent',
    repository: 'weakagent',
    description: '轻量级 Python Agent Runtime。统一自定义 Agent 的注册、执行与会话管理，支持工具调用、MCP 接入、多轮对话与父子 Agent 编排。',
    stack: ['Python', 'AgentRuntime', 'MCP'],
  },
  {
    id: 'mri', topic: 'Medical AI', title: 'Medical Image Analysis',
    repository: 'weakMRI',
    description: '围绕 MRI 数据处理、医学图像分割和论文复现整理实验流程，将预处理与分析步骤写成可追溯的研究笔记。',
    stack: ['MRI', '图像分割', '论文复现'],
  },
  {
    id: 'xiaodai', topic: 'Voice Interaction', title: 'xiaodai',
    repository: 'xiaodai',
    description: '将 WeakAgent 接入语音助手，串起麦克风转写、Agent 对话和语音合成，支持本地与云端语音识别配置。',
    stack: ['ASR', 'WeakAgent', 'TTS'],
  },
  {
    id: 'retrieval', topic: 'Information Retrieval', title: 'RAG & Retrieval',
    repository: 'weakKnowledgeBase',
    description: '将 Markdown 博客接入可追溯的知识问答。在运行中的知识库使用 SQLite FTS5 与 WeakAgent 做多轮检索和来源引用，同时记录 BM25、向量检索和检索评估的实践。',
    stack: ['SQLite FTS5', 'BM25', 'RAG'],
  },
] as const;

export type PortfolioProject = (typeof PROJECTS)[number];

export function repositoryUrl(project: PortfolioProject) {
  return `${GITHUB_OWNER}/${project.repository}`;
}

export const WRITING = [
  {
    id: 'yolo', label: 'YOLO 结构与消融笔记', topic: '计算机视觉',
    indexedTitle: '2025年5月4日 yolo细节详解', sourcePath: '2025年5月4日-yolo汇总.md',
  },
  {
    id: 'mri', label: 'MRI 论文复现笔记', topic: '医学影像',
    indexedTitle: '2026年7月20日 MRI论文复现', sourcePath: '2026年7月20日-MRI-论文复现.md',
  },
  {
    id: 'rag', label: 'RAG 架构、BM25 与向量检索', topic: '信息检索',
    indexedTitle: '2025年6月2日 RAG', sourcePath: '2025年6月2日-rag_1框架.md',
  },
  {
    id: 'agent', label: '自研 Agent 的设计与运行机制', topic: 'Agent 工程',
    indexedTitle: '2026年5月8日 Agent框架-自研', sourcePath: '2026年5月8日-Agent框架-自研.md',
  },
  {
    id: 'inference', label: 'TensorRT 模型推理实践', topic: '推理部署',
    indexedTitle: '2025年5月13日 TensorRT3infer', sourcePath: '2025年5月13日-deploy_TensorRT3infer.md',
  },
] as const;

function writingSearch(title: string) {
  return new URLSearchParams({ q: title });
}

export function writingHref(article: (typeof WRITING)[number], id?: string) {
  return id ? `/knowledge/${encodeURIComponent(id)}` : `/knowledge/search?${writingSearch(article.indexedTitle)}`;
}

export async function fetchPortfolioWriting(signal: AbortSignal) {
  const results = await Promise.allSettled(WRITING.map(async (article) => {
    const page = await fetchEntryPage(`?${writingSearch(article.indexedTitle)}`, signal);
    const entry = page.items.find((item) => item.source_path === article.sourcePath);
    return [article.id, entry?.id] as const;
  }));
  return new Map(results.flatMap((result) => result.status === 'fulfilled' ? [result.value] : []));
}

export const JOURNEY = [
  { date: '2025-05', title: '从检测与部署开始', description: '梳理 YOLO 结构与消融方法，记录 TensorRT 模型推理流程。' },
  { date: '2025-06', title: '进入检索增强生成', description: '整理 BM25、向量检索与知识增强生成的基本架构。' },
  { date: '2026-05', title: '实现自己的 Agent Runtime', description: '记录 Agent 调用链与会话设计，把工具调用和 MCP 接入运行时。' },
  { date: '2026-07', title: '推进 MRI 论文复现', description: '从 MRI 基础、软件工具过渡到论文复现与数据处理记录。' },
  { date: '2026-11', title: '验证轻量化的代价', description: '在小目标检测实验中对照参数、精度和 GPU 延迟，复查结构改动的实际收益。' },
] as const;
