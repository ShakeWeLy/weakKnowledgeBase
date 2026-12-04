# weakKnowledgeBase

个人知识库：博客 Markdown（`blogs/`）+ 后端索引/检索（`backend/`）+ 前端浏览（`frontend/`）。博客正文单独托管在子模块 [weakPosts](https://github.com/ShakeWeLy/weakPosts.git)。

## Clone

```bash
git clone --recurse-submodules https://github.com/ShakeWeLy/weakKnowledgeBase.git
```

若已 clone 外层仓库：

```bash
git submodule update --init --recursive
```

## 启动知识库与问答

在仓库根目录安装后端依赖和仓库内的 WeakAgent wheel，再启动 API。

```bash
uv venv
uv pip install -r backend/requirements.txt ./weakagent-0.3.2-py3-none-any.whl
uv run --no-sync uvicorn main:app --app-dir backend --port 8020
```

另开终端，从 `frontend/` 安装并启动前端。

```bash
cd frontend
npm ci
npm run dev
```

从右下角的「问 AI」气泡或顶部的[知识问答](http://localhost:5173/knowledge/ask)提问。问答使用启动时同步的 SQLite 文章索引做关键词检索，将问题和最多四段文章片段发送给 WeakAgent 配置的模型。结果下方会列出可打开的参考文章。模型暂时不可用时，页面仍会显示检索到的文章片段。

两个入口共享当前对话。第一条问题会自动创建会话，后续问题沿用同一个 WeakAgent 会话并结合近期话题做检索。点击「新对话」可以清空当前记录并开始一个独立会话。刷新浏览器或重启后端后需要开始新对话。

问答默认使用仓库根目录 `config.toml` 中的 `[llm.deepseek_default]`。可用 `RAG_LLM_CONFIG` 切换到其他配置，使用 `RAG_LLM_API_KEY` 从环境变量提供密钥。

使用 MiMo 时，在仓库根目录的 `.env` 中设置 `RAG_LLM_CONFIG=mimo_default` 和 `MIMO_API_KEY`，然后在启动命令末尾加上 `--env-file .env`。

## 新建博客草稿

用 CLI 生成带 YAML frontmatter 的空白 Markdown（写入 `blogs/`）：

```bash
py scripts/new_blog.py tensorRT3 \
  --title 模型构建日志 \
  -c Engineering \
  -s PyTorch \
  -t dl,python
```

生成示例：

```text
blogs/2026年11月25日-torch模型构建汇总.md
```

```yaml
---
title: 2026年11月25日 模型构建日志
date: 2026-11-25 14:30:00
category: Engineering
subcategory: PyTorch
tags:
  - dl
  - python
---
```

### 常用参数

| 参数 | 说明 |
|------|------|
| `name` | 文件名 slug（默认也作为标题） |
| `--slug` | 覆盖文件名 slug |
| `--title` | 覆盖标题（可与 slug 不同） |
| `-c` / `--category` | `AI & ML` · `Medical AI` · `Engineering` · `Research` · `Project` · `Personal` |
| `-s` / `--subcategory` | 二级分类，如 `PyTorch` / `Deploy` / `CV` |
| `-t` / `--tags` | 逗号分隔标签，如 `dl,python` |
| `--date` | 自定义时间，如 `2026-10-01 13:34:51` |
| `--asset` | 顺带创建同名图片目录 |
| `-f` / `--force` | 覆盖已有文件 |

查看全部选项：

```bash
py scripts/new_blog.py --help
```
