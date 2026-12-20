import { formatMoney } from '@/lib/format';
import type { CalculationResult } from '@/lib/types';
import { LenderCard } from './LenderCard';

interface Props {
  result: CalculationResult | null;
  loading: boolean;
  slow: boolean;
  error: string | null;
}

export function ResultsPanel({ result, loading, slow, error }: Props) {
  if (error && !result) {
    return <Notice tone="error">{error}</Notice>;
  }

  if (!result) {
    return (
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
        ))}
        {slow && <SlowNotice />}
      </div>
    );
  }

  const best = result.results.filter((r) => result.bestLenderIds.includes(r.lenderId));
  const bestAmount = best[0]?.maxBorrowing ?? 0;

  return (
    <div className={`space-y-4 transition-opacity ${loading ? 'opacity-60' : ''}`}>
      <div className="rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-700 p-5 text-white shadow-sm">
        {best.length > 0 ? (
          <>
            <p className="text-sm text-indigo-100">
              Highest borrowing power{best.length > 1 ? ' (tied)' : ''}
            </p>
            <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums">{formatMoney(bestAmount)}</p>
            <p className="mt-1 text-sm text-indigo-100">with {best.map((b) => b.lenderName).join(' and ')}</p>
          </>
        ) : (
          <>
            <p className="text-sm text-indigo-100">Borrowing power</p>
            <p className="mt-1 text-2xl font-bold">No lender can offer a loan</p>
            <p className="mt-1 text-sm text-indigo-100">
              Expenses and commitments are higher than income for every lender.
            </p>
          </>
        )}
      </div>

      {error && <Notice tone="error">{error}</Notice>}
      {slow && <SlowNotice />}

      <div className="grid gap-4 md:grid-cols-3">
        {result.results.map((lender) => (
          <LenderCard
            key={lender.lenderId}
            result={lender}
            isBest={result.bestLenderIds.includes(lender.lenderId)}
            bestAmount={bestAmount}
          />
        ))}
      </div>
    </div>
  );
}

function SlowNotice() {
  return (
    <Notice tone="info">
      Waking up the server. The free hosting tier sleeps when idle, so the first request can take up to a minute.
    </Notice>
  );
}

function Notice({ tone, children }: { tone: 'error' | 'info'; children: React.ReactNode }) {
  const styles =
    tone === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-sky-200 bg-sky-50 text-sky-800';
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`col-span-full rounded-lg border px-4 py-3 text-sm ${styles}`}>
      {children}
    </div>
  );
}