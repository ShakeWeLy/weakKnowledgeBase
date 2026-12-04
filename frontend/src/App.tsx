import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';

import { Layout } from './components/Layout';
import { LoadingBlock } from './components/common/StateBlock';
import { KnowledgeExplorerPage } from './pages/KnowledgeExplorerPage';
import { KnowledgeSearchPage } from './pages/KnowledgeSearchPage';
import { NotFoundPage } from './pages/NotFoundPage';

// The detail page pulls in the markdown renderer and highlight.js, so it is loaded on demand.
const KnowledgeDetailPage = lazy(() =>
  import('./pages/KnowledgeDetailPage').then((module) => ({ default: module.KnowledgeDetailPage })),
);
const KnowledgeAskPage = lazy(() => import('./components/knowledge/KnowledgeAsk'));
const KnowledgeGraphPage = lazy(() => import('./pages/KnowledgeGraphPage'));
const KnowledgeOverviewPage = lazy(() => import('./pages/KnowledgeOverviewPage'));
const PortfolioPage = lazy(() => import('./pages/PortfolioPage'));

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={
            <Suspense fallback={<LoadingBlock label="加载知识总览…" />}>
              <KnowledgeOverviewPage />
            </Suspense>
          } />
          <Route path="knowledge" element={<KnowledgeExplorerPage />} />
          <Route path="portfolio" element={
            <Suspense fallback={<LoadingBlock label="加载作品集…" />}>
              <PortfolioPage />
            </Suspense>
          } />
          <Route path="knowledge/search" element={<KnowledgeSearchPage />} />
          <Route
            path="knowledge/graph"
            element={
              <Suspense fallback={<LoadingBlock label="加载图谱…" />}>
                <KnowledgeGraphPage />
              </Suspense>
            }
          />
          <Route
            path="knowledge/ask"
            element={
              <Suspense fallback={<LoadingBlock label="加载页面…" />}>
                <KnowledgeAskPage />
              </Suspense>
            }
          />
          <Route
            path="knowledge/:entryId"
            element={
              <Suspense fallback={<LoadingBlock label="加载页面…" />}>
                <KnowledgeDetailPage />
              </Suspense>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
