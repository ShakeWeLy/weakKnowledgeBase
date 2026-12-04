import { NavLink, Outlet } from 'react-router-dom';
import { BookOpen, BriefcaseBusiness, LayoutDashboard, MessageCircle, Network, Search } from 'lucide-react';

import { cn } from '../lib/utils';
import { KnowledgeAskBubble } from './knowledge/KnowledgeAskBubble';

const NAV_ITEMS = [
  { name: '总览', path: '/', icon: LayoutDashboard, end: true },
  { name: '知识探索', path: '/knowledge', icon: BookOpen, end: true },
  { name: '全文检索', path: '/knowledge/search', icon: Search, end: false },
  { name: '知识图谱', path: '/knowledge/graph', icon: Network, end: true },
  { name: '知识问答', path: '/knowledge/ask', icon: MessageCircle, end: true },
  { name: '作品集', path: '/portfolio', icon: BriefcaseBusiness, end: true },
];

/** Same header/nav treatment as record-app's Topbar so the two apps feel like one product. */
export function Layout() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex min-h-14 flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2 sm:px-6">
          <NavLink to="/" end className="flex items-center gap-2 text-xl font-bold text-primary">
            <div className="flex h-6 w-6 items-center justify-center rounded bg-primary text-primary-foreground">W</div>
            Weakly 知识库
          </NavLink>
          <nav className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-sm font-medium text-muted-foreground sm:gap-x-5">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  cn('flex items-center gap-1.5 transition-colors hover:text-foreground sm:gap-2', isActive && 'text-foreground')
                }
              >
                <item.icon className="h-4 w-4" />
                {item.name}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="flex min-h-0 flex-1">
        <Outlet />
      </main>
      <KnowledgeAskBubble />
    </div>
  );
}
