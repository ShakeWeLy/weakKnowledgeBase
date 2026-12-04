import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { MessageCircle, X } from 'lucide-react';

import { cn } from '../../lib/utils';
import { LoadingBlock } from '../common/StateBlock';

const KnowledgeAsk = lazy(() => import('./KnowledgeAsk'));

export function KnowledgeAskBubble() {
  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const launcher = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    launcher.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    panel.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing) close();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [close, open]);

  function toggle() {
    if (open) {
      close();
    } else {
      setHasOpened(true);
      setOpen(true);
    }
  }

  return (
    <div className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex max-w-[calc(100vw-2rem)] flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      <section
        ref={panel}
        id="knowledge-ask-panel"
        role="dialog"
        aria-labelledby="knowledge-ask-heading"
        tabIndex={-1}
        hidden={!open}
        className={cn(
          'h-[min(34rem,calc(100dvh-9rem))] w-96 max-w-full flex-col overflow-hidden rounded-2xl border bg-card shadow-xl shadow-foreground/15 outline-none',
          open && 'flex',
        )}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b px-4 py-2.5">
          <h2 id="knowledge-ask-heading" className="flex items-center gap-2 text-sm font-semibold">
            <MessageCircle aria-hidden="true" className="size-4 text-accent" />
            问 AI
          </h2>
          <button
            type="button"
            aria-label="关闭问 AI"
            onClick={close}
            className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </header>
        {hasOpened && (
          <Suspense fallback={<LoadingBlock label="正在打开问答…" />}>
            <KnowledgeAsk compact onSourceOpen={close} />
          </Suspense>
        )}
      </section>
      <button
        ref={launcher}
        type="button"
        aria-controls="knowledge-ask-panel"
        aria-expanded={open}
        aria-label={open ? '收起问 AI' : '问 AI'}
        title={open ? '收起问 AI' : '问 AI'}
        onClick={toggle}
        className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground shadow-lg shadow-accent/30 transition-colors hover:bg-accent/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:size-14"
      >
        {open ? <X aria-hidden="true" className="size-5" /> : <MessageCircle aria-hidden="true" className="size-6" />}
      </button>
    </div>
  );
}
