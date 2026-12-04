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
