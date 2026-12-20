import type { ApplicantType, ClientInputs, NumericField } from './types';

export type FormValues = { applicantType: ApplicantType } & Record<NumericField, string>;
export type FormErrors = Partial<Record<NumericField, string>>;

export interface FieldConfig {
  key: NumericField;
  label: string;
  prefix?: string;
  suffix?: string;
  integer?: boolean;
  min?: number;
  max?: number;
  hint?: string;
}

export const fieldGroups: { title: string; fields: FieldConfig[] }[] = [
  {
    title: 'Income',
    fields: [
      { key: 'netMonthlyIncome', label: 'Net income (after tax)', prefix: '$', suffix: '/mo', hint: 'All applicants combined' },
      { key: 'grossAnnualIncome', label: 'Gross income', prefix: '$', suffix: '/yr', hint: 'All applicants combined' },
      { key: 'rentalIncomeMonthly', label: 'Rental income', prefix: '$', suffix: '/mo' },
    ],
  },
  {
    title: 'Expenses and debts',
    fields: [
      { key: 'declaredLivingExpenses', label: 'Living expenses', prefix: '$', suffix: '/mo' },
      { key: 'existingLoanRepayments', label: 'Existing loan repayments', prefix: '$', suffix: '/mo', hint: 'Car, personal and other home loans' },
      { key: 'existingLoanBalances', label: 'Existing loan balances', prefix: '$', suffix: 'total' },
      { key: 'creditCardLimits', label: 'Credit card limits', prefix: '$', suffix: 'total' },
    ],
  },
];

export const dependantsField: FieldConfig = { key: 'dependants', label: 'Dependants', integer: true, max: 20 };
export const loanTermField: FieldConfig = { key: 'loanTermYears', label: 'Loan term', suffix: 'years', integer: true, min: 1, max: 40 };

const allFields = [dependantsField, loanTermField, ...fieldGroups.flatMap((g) => g.fields)];

export const fieldLabels: Record<NumericField, string> = Object.fromEntries(
  allFields.map((f) => [f.key, f.label]),
) as Record<NumericField, string>;

export const exampleValues: FormValues = {
  applicantType: 'COUPLE',
  dependants: '2',
  netMonthlyIncome: '12800',
  grossAnnualIncome: '160000',
  rentalIncomeMonthly: '2400',
  declaredLivingExpenses: '4500',
  existingLoanRepayments: '650',
  existingLoanBalances: '25000',
  creditCardLimits: '15000',
  loanTermYears: '30',
};

export const toFormValues = (inputs: ClientInputs): FormValues => ({
  applicantType: inputs.applicantType,
  ...(Object.fromEntries(allFields.map((f) => [f.key, String(inputs[f.key])])) as Record<NumericField, string>),
});

/** Mirrors the backend rules so users get instant feedback; the server still validates. */
export function parseForm(values: FormValues): { inputs?: ClientInputs; errors: FormErrors } {
  const errors: FormErrors = {};
  const numbers = {} as Record<NumericField, number>;

  for (const field of allFields) {
    const raw = values[field.key].trim();
    const value = Number(raw);
    const min = field.min ?? 0;

    if (raw === '') errors[field.key] = 'Required';
    else if (!Number.isFinite(value)) errors[field.key] = 'Enter a number';
    else if (value < min) errors[field.key] = min === 0 ? 'Cannot be negative' : `Must be at least ${min}`;
    else if (field.max !== undefined && value > field.max) errors[field.key] = `Cannot be more than ${field.max}`;
    else if (field.integer && !Number.isInteger(value)) errors[field.key] = 'Must be a whole number';
    else if (!field.integer && Math.round(value * 100) !== value * 100) errors[field.key] = 'Use at most 2 decimal places';
    else if (value > 100_000_000) errors[field.key] = 'This looks too large';

    numbers[field.key] = value;
  }

  if (!errors.netMonthlyIncome && !errors.grossAnnualIncome && numbers.netMonthlyIncome * 12 > numbers.grossAnnualIncome) {
    errors.netMonthlyIncome = 'Net income × 12 cannot be more than gross income';
  }

  if (Object.keys(errors).length > 0) return { errors };
  return { inputs: { applicantType: values.applicantType, ...numbers }, errors };
}