import { ArrowDown, ArrowRight, ArrowUpRight, AudioLines, FileText, GitBranch, Layers3, ScanLine, Search } from 'lucide-react';
import { Link } from 'react-router-dom';

import {
  fetchPortfolioWriting, GITHUB_PROFILE, JOURNEY, PROJECTS, repositoryUrl, WRITING, writingHref, type PortfolioProject,
} from '../components/portfolio/portfolioContent';
import { useAsyncResource } from '../hooks/useAsyncResource';
import './portfolio.css';

function ProjectVisual({ project }: { project: PortfolioProject }) {
  if (project.id === 'model-zoo') {
    return (
      <div className="portfolio-project-visual portfolio-yolo">
        <a href="/portfolio/sgc-yolov5-tradeoff.png" target="_blank" rel="noreferrer" aria-label="查看完整 SGC-YOLOv5 实验图">
          <img
            src="/portfolio/sgc-yolov5-tradeoff.png"
            alt="SGC-YOLOv5 的 Det_Fly 测试集精度对参数量和计算量的实验散点图"
            loading="lazy"
            width="1950"
            height="780"
          />
        </a>
      </div>
    );
  }

  if (project.id === 'weakagent') {
    return (
      <div className="portfolio-project-visual portfolio-runtime">
        <div className="portfolio-code">
          <div className="portfolio-code-title">AgentRuntime <span>Python</span></div>
          <pre><code><span>runtime</span> = await AgentRuntime.instance(){'\n'}<span>agent_id</span> = runtime.create_agent(<b>"chat"</b>){'\n'}<span>reply</span> = await runtime.run(agent_id, request=question)</code></pre>
        </div>
      </div>
    );
  }

  if (project.id === 'mri') {
    return (
      <figure className="portfolio-project-visual portfolio-mri">
        <img src="/portfolio/mri-study.jpg" alt="合成 MRI 切片概念插图" loading="lazy" />
        <figcaption>合成影像示意</figcaption>
      </figure>
    );
  }

  if (project.id === 'xiaodai') {
    return (
      <div className="portfolio-project-visual portfolio-voice">
        <div className="portfolio-signal" aria-hidden="true">
          {[13, 33, 22, 45, 71, 47, 90, 65, 30, 55, 78, 42, 22, 37, 13].map((height, index) => (
            <i key={index} style={{ height: `${height}%` }} />
          ))}
        </div>
        <div className="portfolio-flow" aria-label="从语音识别到 Agent 对话，再到语音合成">
          <span><AudioLines aria-hidden="true" /> ASR</span><ArrowRight aria-hidden="true" />
          <span>WeakAgent</span><ArrowRight aria-hidden="true" /><span>TTS</span>
        </div>
      </div>
    );
  }

  return (
    <div className="portfolio-project-visual portfolio-retrieval">
      <div className="portfolio-flow" aria-label="Markdown、全文检索、多轮问答">
        <span><FileText aria-hidden="true" /> Markdown</span>
        <ArrowRight aria-hidden="true" />
        <span><Search aria-hidden="true" /> SQLite FTS5</span>
        <ArrowRight aria-hidden="true" />
        <span><Layers3 aria-hidden="true" /> WeakAgent</span>
      </div>
    </div>
  );
}

function ProjectCard({ project, mriWriting }: { project: PortfolioProject; mriWriting: string }) {
  return (
    <article className={`portfolio-project portfolio-project-${project.id}`}>
      <ProjectVisual project={project} />
      <div className="portfolio-project-content">
        <p className="portfolio-project-topic">{project.topic}</p>
        <h3>{project.title}</h3>
        <p className="portfolio-project-description">{project.description}</p>
        <ul aria-label="技术栈" className="portfolio-stack">
          {project.stack.map((item) => <li key={item}>{item}</li>)}
        </ul>
        <div className="portfolio-project-links">
          <a href={repositoryUrl(project)} target="_blank" rel="noreferrer">
            <GitBranch aria-hidden="true" /> {project.repository} <ArrowUpRight aria-hidden="true" />
          </a>
          {project.id === 'mri' && <Link to={mriWriting}>研究笔记 <ArrowRight aria-hidden="true" /></Link>}
          {project.id === 'retrieval' && <Link to="/knowledge/ask">体验知识问答 <ArrowRight aria-hidden="true" /></Link>}
        </div>
        {project.id === 'mri' && <p className="portfolio-repo-note">仓库链接可能需要 GitHub 访问权限。</p>}
      </div>
    </article>
  );
}

export default function PortfolioPage() {
  const writing = useAsyncResource(fetchPortfolioWriting);
  const articleIds = writing.status === 'ready' ? writing.data : undefined;
  const mriArticle = WRITING[1];

  return (
    <div className="portfolio-page">
      <div className="portfolio-container">
        <header className="portfolio-hero">
          <div className="portfolio-hero-copy">
            <p className="portfolio-role"><ScanLine aria-hidden="true" /> AI Engineer / Research &amp; Engineering</p>
            <h1>Weakly's<br />Portfolio</h1>
            <p className="portfolio-intro">
              我是 Weakly，关注计算机视觉与医学图像分析，也构建检索与 Agent 系统。从模型实验到工具落地，我会记录设计取舍、复现步骤和推理表现。
            </p>
            <div className="portfolio-hero-links">
              <a className="portfolio-primary-link" href="#selected-projects">查看精选项目 <ArrowDown aria-hidden="true" /></a>
              <a className="portfolio-text-link" href="#contact">联系方式 <ArrowUpRight aria-hidden="true" /></a>
            </div>
          </div>
          <div className="portfolio-hero-media">
            <img src="/portfolio/engineering-still-life.jpg" alt="" width="1672" height="941" fetchPriority="high" />
          </div>
        </header>

        <section id="selected-projects" className="portfolio-section" aria-labelledby="portfolio-projects-heading">
          <div className="portfolio-section-heading">
            <h2 id="portfolio-projects-heading">Selected Projects</h2>
            <span>精选项目</span>
          </div>
          <div className="portfolio-project-grid">
            {PROJECTS.map((project) => (
              <ProjectCard key={project.id} project={project} mriWriting={writingHref(mriArticle, articleIds?.get(mriArticle.id))} />
            ))}
          </div>
        </section>

        <div className="portfolio-notes">
          <section id="writing" className="portfolio-section" aria-labelledby="portfolio-writing-heading">
            <div className="portfolio-section-heading">
              <h2 id="portfolio-writing-heading">Knowledge &amp; Writing</h2>
              <span>精选文章</span>
            </div>
            <ul className="portfolio-writing-list">
              {WRITING.map((article) => (
                <li key={article.id}>
                  <Link to={writingHref(article, articleIds?.get(article.id))}>
                    <span><small>{article.topic}</small>{article.label}</span>
                    <ArrowUpRight aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="portfolio-section" aria-labelledby="portfolio-journey-heading">
            <div className="portfolio-section-heading">
              <h2 id="portfolio-journey-heading">Learning Journey</h2>
              <span>学习轨迹</span>
            </div>
            <ol className="portfolio-journey-list">
              {JOURNEY.map((milestone) => (
                <li key={milestone.date}>
                  <time dateTime={milestone.date}>{milestone.date.replace('-', '.')}</time>
                  <div><h3>{milestone.title}</h3><p>{milestone.description}</p></div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <footer id="contact" className="portfolio-contact">
          <div><h2>Contact</h2><p>招聘与技术交流</p></div>
          <a className="portfolio-primary-link" href={GITHUB_PROFILE} target="_blank" rel="noreferrer">
            <GitBranch aria-hidden="true" /> GitHub / @ShakeWeLy <ArrowUpRight aria-hidden="true" />
          </a>
        </footer>
      </div>
    </div>
  );
}
