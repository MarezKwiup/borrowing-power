import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ClientInputsDto } from './client-inputs.dto.js';

const valid = {
  applicantType: 'COUPLE',
  dependants: 2,
  netMonthlyIncome: 12800,
  grossAnnualIncome: 160000,
  rentalIncomeMonthly: 2400,
  declaredLivingExpenses: 4500,
  existingLoanRepayments: 650,
  existingLoanBalances: 25000,
  creditCardLimits: 15000,
  loanTermYears: 30,
};

async function errorsFor(input: object) {
  const dto = plainToInstance(ClientInputsDto, input);
  const errors = await validate(dto);
  return errors.flatMap((e) => Object.values(e.constraints ?? {}));
}

describe('ClientInputsDto', () => {
  it('accepts valid input', async () => {
    expect(await errorsFor(valid)).toEqual([]);
  });

  it('defaults the loan term to 30 years', async () => {
    const { loanTermYears, ...rest } = valid;
    const dto = plainToInstance(ClientInputsDto, rest);
    expect(dto.loanTermYears).toBe(30);
    expect(await validate(dto)).toHaveLength(0);
  });

  it('rejects negative amounts with a clear message', async () => {
    expect(await errorsFor({ ...valid, netMonthlyIncome: -1 })).toContain(
      'Net monthly income cannot be negative',
    );
  });

  it('rejects fractional dependants', async () => {
    expect(await errorsFor({ ...valid, dependants: 1.5 })).toContain(
      'Dependants must be a whole number',
    );
  });

  it('rejects an unknown applicant type', async () => {
    expect(await errorsFor({ ...valid, applicantType: 'TRIPLE' })).toContain(
      'Applicant type must be SINGLE or COUPLE',
    );
  });

  it('rejects numbers sent as strings', async () => {
    expect(await errorsFor({ ...valid, grossAnnualIncome: '160000' })).toContain(
      'Gross annual income must be a number',
    );
  });

  it('rejects a zero-year loan term', async () => {
    expect(await errorsFor({ ...valid, loanTermYears: 0 })).toContain(
      'Loan term must be at least 1 year',
    );
  });

  it('rejects missing fields', async () => {
    const { creditCardLimits, ...rest } = valid;
    expect(await errorsFor(rest)).toContain('Credit card limits must be a number');
  });

  it('rejects net income that is more than gross income', async () => {
    expect(await errorsFor({ ...valid, netMonthlyIncome: 12_800_000 })).toContain(
      'Net monthly income × 12 cannot be more than gross annual income',
    );
  });

  it('accepts net income exactly equal to gross income', async () => {
    expect(await errorsFor({ ...valid, netMonthlyIncome: 10000, grossAnnualIncome: 120000 })).toEqual([]);
  });
});