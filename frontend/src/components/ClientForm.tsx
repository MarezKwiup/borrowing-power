import { dependantsField, fieldGroups, loanTermField, type FormErrors, type FormValues } from '@/lib/form';
import type { ApplicantType, NumericField } from '@/lib/types';
import { NumberField } from './NumberField';

interface Props {
  values: FormValues;
  errors: FormErrors;
  loading: boolean;
  onChange: (values: FormValues) => void;
  onSubmit: () => void;
}

const applicantOptions: { value: ApplicantType; label: string }[] = [
  { value: 'SINGLE', label: 'Single' },
  { value: 'COUPLE', label: 'Couple' },
];

export function ClientForm({ values, errors, loading, onChange, onSubmit }: Props) {
  const setField = (key: NumericField) => (value: string) => onChange({ ...values, [key]: value });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="space-y-6"
    >
      <Section title="Applicants">
        <div>
          <span className="mb-1 block text-sm font-medium text-slate-700">Applicant type</span>
          <div role="radiogroup" className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
            {applicantOptions.map((option) => {
              const selected = values.applicantType === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onChange({ ...values, applicantType: option.value })}
                  className={`rounded-md py-1.5 text-sm font-medium transition ${
                    selected ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
        <NumberField
          field={dependantsField}
          value={values.dependants}
          error={errors.dependants}
          onChange={setField('dependants')}
        />
      </Section>

      {fieldGroups.map((group) => (
        <Section key={group.title} title={group.title}>
          {group.fields.map((field) => (
            <NumberField
              key={field.key}
              field={field}
              value={values[field.key]}
              error={errors[field.key]}
              onChange={setField(field.key)}
            />
          ))}
        </Section>
      ))}

      <Section title="Loan">
        <NumberField
          field={loanTermField}
          value={values.loanTermYears}
          error={errors.loanTermYears}
          onChange={setField('loanTermYears')}
        />
      </Section>

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60"
      >
        {loading ? 'Calculating…' : 'Calculate borrowing power'}
      </button>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">{title}</legend>
      {children}
    </fieldset>
  );
}