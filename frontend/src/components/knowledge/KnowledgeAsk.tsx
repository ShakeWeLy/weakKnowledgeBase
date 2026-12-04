import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Plus, Send } from 'lucide-react';
import Markdown from 'react-markdown';
import { Link } from 'react-router-dom';
import remarkGfm from 'remark-gfm';

import { cn } from '../../lib/utils';
import { useKnowledgeChat } from '../../store/knowledgeChatStore';

export default function KnowledgeAsk({ compact = false, onSourceOpen }: {
  compact?: boolean;
  onSourceOpen?: () => void;
}) {
  const questionId = useId();
  const transcript = useRef<HTMLDivElement>(null);
  const [question, setQuestion] = useState('');
  const { sessionId, turns, pending, startError, start, send } = useKnowledgeChat();

  useEffect(() => {
    if (compact && transcript.current) {
      transcript.current.scrollTop = transcript.current.scrollHeight;
    }
  }, [compact, turns]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = question.trim();
    if (pending || !text) return;
    setQuestion('');
    void send(text);
  }

  const header = (
    <div className={cn('flex shrink-0 flex-wrap items-center gap-2', compact ? 'justify-end border-b px-3 py-2' : 'justify-between')}>
      {!compact && <h1 className="text-2xl font-semibold">知识问答</h1>}
      <button
        type="button"
        disabled={!!pending}
        onClick={() => { void start(); }}
        className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-sm hover:bg-secondary disabled:opacity-50"
      >
        <Plus className="size-4" aria-hidden="true" />
        {pending === 'starting' ? '正在创建…' : '新对话'}
      </button>
    </div>
  );

  const messages = (
    <div
      ref={transcript}
      role="log"
      aria-label="对话记录"
      className={cn('space-y-4', compact && 'min-h-0 flex-1 overflow-y-auto overscroll-contain bg-background p-4')}
    >
      {startError && <p role="alert" className="text-sm text-destructive">{startError}</p>}
      {turns.map((turn, index) => (
        <div key={index} className="min-w-0 space-y-2">
          <p className="ml-auto w-fit max-w-[90%] rounded-xl rounded-tr-sm bg-secondary px-3 py-2 text-sm wrap-anywhere text-secondary-foreground">
            {turn.question}
          </p>
          {turn.error && <p role="alert" className="rounded-md border border-destructive/30 p-3 text-sm text-destructive">{turn.error}</p>}
          {turn.answer && (
            <section className={cn('space-y-3 rounded-lg border bg-card', compact ? 'p-3' : 'p-4 sm:p-6')}>
              <h2 className={cn('font-semibold', compact ? 'text-sm' : 'text-lg')}>
                {turn.answer.status === 'answered' ? '回答' : '检索结果'}
              </h2>
              <div className="prose prose-sm max-w-none wrap-anywhere dark:prose-invert">
                <Markdown remarkPlugins={[remarkGfm]} disallowedElements={['img', 'a']} unwrapDisallowed skipHtml>
                  {turn.answer.answer}
                </Markdown>
              </div>
              {turn.answer.sources.length > 0 && (
                <div className="space-y-2 border-t pt-3">
                  <h3 className="text-sm font-semibold">参考文章</h3>
                  <ol className="list-decimal space-y-2 pl-5 text-sm">
                    {turn.answer.sources.map((source) => (
                      <li key={source.entry_id}>
                        <Link
                          to={`/knowledge/${encodeURIComponent(source.entry_id)}`}
                          onClick={onSourceOpen}
                          className="text-primary underline underline-offset-2"
                        >
                          {source.title}
                        </Link>
                        <p className="line-clamp-2 break-words text-muted-foreground">{source.excerpt}</p>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </section>
          )}
        </div>
      ))}
      {pending === 'answering' && <p role="status" className="text-sm text-muted-foreground">正在检索文章并生成回答…</p>}
    </div>
  );

  const form = (
    <form onSubmit={submit} className={compact ? 'flex shrink-0 items-end gap-2 border-t p-3' : 'space-y-3'}>
      <label htmlFor={questionId} className={compact ? 'sr-only' : 'block text-sm font-medium'}>你的问题</label>
      <textarea
        id={questionId}
        className={cn(
          'min-w-0 rounded-md border border-input bg-background px-3 py-2 text-sm',
          compact ? 'min-h-11 flex-1 resize-none' : 'w-full resize-y',
        )}
        placeholder={sessionId && turns.length ? '继续提问…' : '例如，UNet 如何用于语义分割？'}
        rows={compact ? 2 : 4}
        maxLength={500}
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
      />
      <button
        type="submit"
        aria-label={compact ? '发送问题' : undefined}
        disabled={!!pending || !question.trim()}
        className={cn(
          'rounded-md font-medium disabled:opacity-50',
          compact ? 'grid size-10 shrink-0 place-items-center bg-accent text-accent-foreground' : 'bg-primary px-4 py-2 text-sm text-primary-foreground',
        )}
      >
        {compact ? <Send aria-hidden="true" className="size-4" /> : '提问'}
      </button>
    </form>
  );

  return (
    <div className={compact ? 'flex min-h-0 flex-1 flex-col' : 'mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:px-6'}>
      {header}
      {messages}
      {form}
    </div>
  );
}
