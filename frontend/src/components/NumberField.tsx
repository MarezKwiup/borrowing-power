import type { FieldConfig } from '@/lib/form';

interface Props {
  field: FieldConfig;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}

export function NumberField({ field, value, error, onChange }: Props) {
  const id = `field-${field.key}`;
  const describedBy = error ? `${id}-error` : field.hint ? `${id}-hint` : undefined;

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
        {field.label}
      </label>
      <div
        className={`flex items-center rounded-lg border bg-white shadow-sm transition focus-within:ring-2 ${
          error
            ? 'border-red-400 focus-within:ring-red-200'
            : 'border-slate-300 focus-within:border-indigo-500 focus-within:ring-indigo-100'
        }`}
      >
        {field.prefix && <span className="pl-3 text-sm text-slate-400">{field.prefix}</span>}
        <input
          id={id}
          type="number"
          inputMode={field.integer ? 'numeric' : 'decimal'}
          step={field.integer ? 1 : 'any'}
          min={field.min ?? 0}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className="w-full min-w-0 bg-transparent px-2 py-2 text-sm tabular-nums text-slate-900 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        />
        {field.suffix && <span className="pr-3 text-xs whitespace-nowrap text-slate-400">{field.suffix}</span>}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-xs text-red-600">
          {error}
        </p>
      ) : (
        field.hint && (
          <p id={`${id}-hint`} className="mt-1 text-xs text-slate-400">
            {field.hint}
          </p>
        )
      )}
    </div>
  );
}