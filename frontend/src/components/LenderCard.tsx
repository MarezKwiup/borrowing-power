import { formatMoney, formatMoneyCents, formatPercent } from '@/lib/format';
import type { LenderResult } from '@/lib/types';

interface Props {
  result: LenderResult;
  isBest: boolean;
  bestAmount: number;
}

export function LenderCard({ result, isBest, bestAmount }: Props) {
  const share = bestAmount > 0 ? (result.maxBorrowing / bestAmount) * 100 : 0;
  const servicingApplied = result.limitApplied === 'SERVICING';

  return (
    <article
      className={`relative flex flex-col rounded-xl border bg-white p-4 shadow-sm transition ${
        isBest ? 'border-emerald-400 ring-2 ring-emerald-100' : 'border-slate-200'
      }`}
    >
      <header className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-slate-900">{result.lenderName}</h3>
          <p className="text-xs text-slate-500">
            {formatPercent(result.interestRate)} · tested at {formatPercent(result.assessmentRate)}
          </p>
        </div>
        {isBest && (
          <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
            Best offer
          </span>
        )}
      </header>

      <div className="mt-4">
        <p className="text-xs font-medium text-slate-500">Maximum borrowing</p>
        <p className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
          {formatMoney(result.maxBorrowing)}
        </p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden>
          <div
            className={`h-full rounded-full ${isBest ? 'bg-emerald-500' : 'bg-indigo-400'}`}
            style={{ width: `${share}%` }}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-medium whitespace-nowrap text-slate-500">Monthly repayment</p>
          <p className="font-semibold text-slate-900 tabular-nums">{formatMoneyCents(result.monthlyRepayment)}</p>
        </div>
        <LimitBadge result={result} />
      </div>

      <dl className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-[13px]">
        <p className="mb-1 text-xs font-semibold text-slate-400">Breakdown</p>
        <Row label="Living expenses" value={formatMoneyCents(result.livingExpensesUsed)} />
        <Row
          label="Monthly surplus"
          value={formatMoneyCents(result.monthlySurplus)}
          className={result.monthlySurplus <= 0 ? 'text-red-600' : undefined}
        />
        <Row label="Servicing" value={formatMoney(result.servicingLimit)} applied={servicingApplied} />
        <Row label="DTI" value={formatMoney(result.dtiLimit)} applied={!servicingApplied} />
      </dl>
    </article>
  );
}

function LimitBadge({ result }: { result: LenderResult }) {
  if (result.negativeSurplus) {
    return (
      <span className="rounded-md bg-red-50 px-2 py-1 text-right text-xs font-medium text-red-700">
        Servicing (negative surplus)
      </span>
    );
  }
  const isDti = result.limitApplied === 'DTI';
  return (
    <span
      className={`rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap ${
        isDti ? 'bg-amber-50 text-amber-700' : 'bg-indigo-50 text-indigo-700'
      }`}
    >
      {isDti ? 'DTI limit' : 'Servicing limit'}
    </span>
  );
}

function Row({
  label,
  value,
  applied,
  className,
}: {
  label: string;
  value: string;
  applied?: boolean;
  className?: string;
}) {
  return (
    <div className="flex justify-between gap-2">
      <dt className="flex items-center gap-1.5 whitespace-nowrap text-slate-500">
        {label}
        {applied && (
          <span className="rounded bg-indigo-50 px-1 text-[10px] font-semibold text-indigo-600 uppercase">
            applied
          </span>
        )}
      </dt>
      <dd className={`tabular-nums ${applied ? 'font-semibold text-slate-900' : 'text-slate-700'} ${className ?? ''}`}>
        {value}
      </dd>
    </div>
  );
}