import { calculateAll, calculateForLender, maxPrincipal, monthlyRepayment } from './calculator.js';
import { ClientInputs, LenderRules } from './calculator.types.js';

const lenderA: LenderRules = {
  id: 'a', name: 'Lender A', interestRate: 6.09, assessmentBuffer: 3.0,
  rentalIncomeShare: 80, creditCardCommitment: 3.0,
  minLivingSingle: 2500, minLivingCouple: 3700, minLivingPerDependant: 900, maxDti: 6,
};
const lenderB: LenderRules = {
  id: 'b', name: 'Lender B', interestRate: 5.89, assessmentBuffer: 3.0,
  rentalIncomeShare: 75, creditCardCommitment: 3.8,
  minLivingSingle: 2700, minLivingCouple: 4000, minLivingPerDependant: 1000, maxDti: 7,
};
const lenderC: LenderRules = {
  id: 'c', name: 'Lender C', interestRate: 6.29, assessmentBuffer: 2.5,
  rentalIncomeShare: 85, creditCardCommitment: 3.0,
  minLivingSingle: 2400, minLivingCouple: 3500, minLivingPerDependant: 800, maxDti: 6,
};
const lenders = [lenderA, lenderB, lenderC];

const case1: ClientInputs = {
  applicantType: 'SINGLE', dependants: 0, netMonthlyIncome: 7500, grossAnnualIncome: 130000,
  rentalIncomeMonthly: 0, declaredLivingExpenses: 2200, existingLoanRepayments: 0,
  existingLoanBalances: 0, creditCardLimits: 10000, loanTermYears: 30,
};
const case2: ClientInputs = {
  applicantType: 'COUPLE', dependants: 2, netMonthlyIncome: 12800, grossAnnualIncome: 160000,
  rentalIncomeMonthly: 2400, declaredLivingExpenses: 4500, existingLoanRepayments: 650,
  existingLoanBalances: 25000, creditCardLimits: 15000, loanTermYears: 30,
};
const case3: ClientInputs = {
  applicantType: 'SINGLE', dependants: 1, netMonthlyIncome: 4000, grossAnnualIncome: 65000,
  rentalIncomeMonthly: 0, declaredLivingExpenses: 3000, existingLoanRepayments: 600,
  existingLoanBalances: 20000, creditCardLimits: 5000, loanTermYears: 30,
};

describe('reference cases from the brief', () => {
  it.each([
    ['1', case1, lenderA, 579000, 'SERVICING', 3504.97],
    ['1', case1, lenderB, 554000, 'SERVICING', 3282.43],
    ['1', case1, lenderC, 607000, 'SERVICING', 3753.21],
    ['2', case2, lenderA, 935000, 'DTI', 5660.01],
    ['2', case2, lenderB, 926000, 'SERVICING', 5486.52],
    ['2', case2, lenderC, 935000, 'DTI', 5781.3],
    ['3', case3, lenderA, 0, 'SERVICING', 0],
    ['3', case3, lenderB, 0, 'SERVICING', 0],
    ['3', case3, lenderC, 6000, 'SERVICING', 37.1],
  ] as const)('case %s, %#', (_case, inputs, lender, max, limit, repayment) => {
    const result = calculateForLender(inputs, lender);
    expect(result.maxBorrowing).toBe(max);
    expect(result.limitApplied).toBe(limit);
    expect(result.monthlyRepayment).toBe(repayment);
  });

  it('flags negative surplus in case 3 for lenders A and B', () => {
    expect(calculateForLender(case3, lenderA).negativeSurplus).toBe(true);
    expect(calculateForLender(case3, lenderB).negativeSurplus).toBe(true);
    expect(calculateForLender(case3, lenderC).negativeSurplus).toBe(false);
  });
});

describe('living expenses', () => {
  it('uses the lender minimum when declared expenses are lower', () => {
    expect(calculateForLender(case1, lenderA).livingExpensesUsed).toBe(2500);
  });
  it('uses declared expenses when they are higher', () => {
    const r = calculateForLender({ ...case1, declaredLivingExpenses: 5000 }, lenderA);
    expect(r.livingExpensesUsed).toBe(5000);
  });
  it('adds the per-dependant amount', () => {
    // couple 3700 + 2 * 900 = 5500 > declared 4500
    expect(calculateForLender(case2, lenderA).livingExpensesUsed).toBe(5500);
  });
});

describe('edge cases', () => {
  it('returns $0 when surplus is exactly zero', () => {
    // case1 lender A surplus is 4700; add 4700 of repayments
    const r = calculateForLender({ ...case1, existingLoanRepayments: 4700 }, lenderA);
    expect(r.monthlySurplus).toBe(0);
    expect(r.maxBorrowing).toBe(0);
    expect(r.monthlyRepayment).toBe(0);
  });

  it('clamps the DTI limit at zero when existing balances exceed it', () => {
    const r = calculateForLender({ ...case1, existingLoanBalances: 1_000_000 }, lenderA);
    expect(r.dtiLimit).toBe(0);
    expect(r.maxBorrowing).toBe(0);
    expect(r.limitApplied).toBe('DTI');
  });

  it('handles all-zero inputs without NaN', () => {
    const zero: ClientInputs = {
      ...case1, netMonthlyIncome: 0, grossAnnualIncome: 0, creditCardLimits: 0,
      declaredLivingExpenses: 0,
    };
    const r = calculateForLender(zero, lenderA);
    expect(r.maxBorrowing).toBe(0);
    expect(Number.isNaN(r.monthlyRepayment)).toBe(false);
  });

  it('handles a 0% interest rate without dividing by zero', () => {
    expect(monthlyRepayment(360000, 0, 30)).toBe(1000);
    expect(maxPrincipal(1000, 0, 30)).toBe(360000);
  });

  it('a shorter term lowers the servicing limit', () => {
    const r30 = calculateForLender(case1, lenderA);
    const r10 = calculateForLender({ ...case1, loanTermYears: 10 }, lenderA);
    expect(r10.servicingLimit).toBeLessThan(r30.servicingLimit);
  });

  it('rounds down to the nearest $1,000, never up', () => {
    const r = calculateForLender(case1, lenderA);
    expect(r.maxBorrowing % 1000).toBe(0);
    expect(r.maxBorrowing).toBeLessThanOrEqual(r.servicingLimit);
  });
});

describe('calculateAll', () => {
  it('marks every lender tied for the highest amount as best', () => {
    expect(calculateAll(case2, lenders).bestLenderIds).toEqual(['a', 'c']);
  });
  it('marks a single best lender', () => {
    expect(calculateAll(case1, lenders).bestLenderIds).toEqual(['c']);
  });
  it('marks no lender as best when nobody will lend', () => {
    expect(calculateAll(case3, [lenderA, lenderB]).bestLenderIds).toEqual([]);
  });
});