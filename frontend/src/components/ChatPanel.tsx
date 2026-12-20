'use client';

import { useEffect, useRef, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { fieldLabels } from '@/lib/form';
import { formatMoney } from '@/lib/format';
import type { CalculationResult, ChatMessage, ClientInputs, NumericField, ToolCall } from '@/lib/types';
import Markdown, { type Components } from 'react-markdown';

const SUGGESTIONS = [
  'Why can this client borrow more from one lender?',
  'What if they paid off the car loan?',
  'How much would the limit change if the credit card limit dropped to $5,000?',
  'Which input is holding this client back the most?',
];

interface Props {
  inputs: ClientInputs | null;
}

export function ChatPanel({ inputs }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, sending]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || !inputs || sending) return;

    const history = [...messages, { role: 'user' as const, content }];
    setMessages(history);
    setDraft('');
    setSending(true);

    try {
      const payload = history.filter((m) => !m.isError).map(({ role, content }) => ({ role, content }));
      const response = await api.chat(inputs, payload);
      setMessages([...history, { role: 'assistant', content: response.reply, toolCalls: response.toolCalls }]);
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Something went wrong. Please try again.';
      setMessages([...history, { role: 'assistant', content: message, isError: true }]);
    } finally {
      setSending(false);
    }
  }

  const disabled = !inputs;

  return (
    <section className="flex h-full flex-col rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div>
          <h2 className="font-semibold text-slate-900">Ask about this scenario</h2>
          <p className="text-xs text-slate-500">Every number comes from the calculator</p>
        </div>
        {messages.length > 0 && (
          <button
            onClick={() => setMessages([])}
            className="text-xs font-medium text-slate-500 hover:text-slate-800"
          >
            Clear
          </button>
        )}
      </header>

      <div className="min-h-64 flex-1 space-y-4 overflow-y-auto px-4 py-4" aria-live="polite">
        {messages.length === 0 && (
          <div className="space-y-2">
            <p className="text-sm text-slate-500">
              {disabled ? 'Calculate a scenario first, then ask questions about it.' : 'Try one of these:'}
            </p>
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                disabled={disabled}
                onClick={() => send(suggestion)}
                className="block w-full rounded-lg border border-slate-200 px-3 py-2 text-left text-sm text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 disabled:opacity-50"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}

        {messages.map((message, index) => (
          <MessageBubble key={index} message={message} />
        ))}

        {sending && (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span className="flex gap-1">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:150ms]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:300ms]" />
            </span>
            Running the numbers…
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
        className="flex gap-2 border-t border-slate-100 p-3"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          disabled={disabled || sending}
          maxLength={2000}
          placeholder={disabled ? 'Calculate first' : 'Ask a question…'}
          aria-label="Your question"
          className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50"
        />
        <button
          type="submit"
          disabled={disabled || sending || !draft.trim()}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </section>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] rounded-2xl rounded-br-sm bg-indigo-600 px-3 py-2 text-sm text-white">
          {message.content}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {message.isError ? (
        <p className="max-w-[95%] rounded-2xl rounded-bl-sm border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {message.content}
        </p>
      ) : (
        <div className="max-w-[95%] space-y-2 rounded-2xl rounded-bl-sm bg-slate-100 px-3 py-2 text-sm text-slate-800">
          <Markdown components={markdownComponents}>{message.content}</Markdown>
        </div>
      )}
      {message.toolCalls?.map((call, index) => <ToolCallCard key={index} call={call} />)}
    </div>
  );
}

const markdownComponents: Components = {
  p: ({ children }) => <p>{children}</p>,
  strong: ({ children }) => <strong className="font-semibold text-slate-900">{children}</strong>,
  ul: ({ children }) => <ul className="list-disc space-y-1 pl-5">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal space-y-1 pl-5">{children}</ol>,
  h1: ({ children }) => <p className="font-semibold">{children}</p>,
  h2: ({ children }) => <p className="font-semibold">{children}</p>,
  h3: ({ children }) => <p className="font-semibold">{children}</p>,
  a: ({ children }) => <span>{children}</span>,
};

/** Shows the raw calculator output behind an answer, so brokers can check every number. */
function ToolCallCard({ call }: { call: ToolCall }) {
  if (call.tool === 'get_lender_rules') {
    return <p className="text-xs text-slate-400">↳ Looked up lender rules</p>;
  }

  if (call.isError) {
    return (
      <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
        A calculation was rejected because the inputs were invalid.
      </p>
    );
  }

  const result = call.result as CalculationResult;
  const changes = Object.entries(call.input) as [NumericField | 'applicantType', unknown][];

  return (
    <div className="rounded-lg border border-slate-200 text-xs">
      <div className="border-b border-slate-100 bg-slate-50 px-3 py-1.5 text-slate-500">
        {changes.length === 0 ? (
          'Calculator: current inputs'
        ) : (
          <>
            Calculator with{' '}
            {changes.map(([key, value], i) => (
              <span key={key}>
                {i > 0 && ', '}
                <span className="font-medium text-slate-700">
                  {key === 'applicantType' ? 'Applicant type' : fieldLabels[key]} = {formatChange(key, value)}
                </span>
              </span>
            ))}
          </>
        )}
      </div>
      <ul className="divide-y divide-slate-100">
        {result.results.map((lender) => (
          <li key={lender.lenderId} className="flex justify-between gap-2 px-3 py-1.5">
            <span className="text-slate-600">{lender.lenderName}</span>
            <span className="tabular-nums">
              <span className="font-semibold text-slate-900">{formatMoney(lender.maxBorrowing)}</span>
              <span className="ml-1 text-slate-400">({lender.limitApplied === 'DTI' ? 'DTI' : 'Servicing'})</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function formatChange(key: string, value: unknown) {
  if (typeof value !== 'number') return String(value);
  if (key === 'dependants') return String(value);
  if (key === 'loanTermYears') return `${value} years`;
  return formatMoney(value);
}