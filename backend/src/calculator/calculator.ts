import {
    CalculationResult,
    ClientInputs,
    LenderResult,
    LenderRules,
} from './calculator.types.js';

const roundCents = (value: number) => Math.round(value * 100) / 100;

// Tiny tolerance so float noise like 578999.9999999 doesn't round down a whole $1,000
const EPSILON = 1e-9;

export function monthlyRate(annualPercent: number): number {
    return annualPercent / 100 / 12;
}

/** Repayment = P * r / (1 - (1 + r)^-n) */
export function monthlyRepayment(principal: number, annualPercent: number, years: number): number {
    if (principal <= 0) return 0;
    const n = years * 12;
    const r = monthlyRate(annualPercent);
    if (r === 0) return principal / n;
    return (principal * r) / (1 - Math.pow(1 + r, -n));
}

/** Pmax = Surplus * (1 - (1 + r)^-n) / r */
export function maxPrincipal(monthlyPayment: number, annualPercent: number, years: number): number {
    if (monthlyPayment <= 0) return 0;
    const n = years * 12;
    const r = monthlyRate(annualPercent);
    if (r === 0) return monthlyPayment * n;
    return (monthlyPayment * (1 - Math.pow(1 + r, -n))) / r;
}

export function calculateForLender(inputs: ClientInputs, lender: LenderRules): LenderResult {
    // 1. Living expenses used
    const baseMinimum =
        inputs.applicantType === 'SINGLE' ? lender.minLivingSingle : lender.minLivingCouple;
    const lenderMinimum = baseMinimum + lender.minLivingPerDependant * inputs.dependants;
    const livingExpensesUsed = Math.max(inputs.declaredLivingExpenses, lenderMinimum);

    // 2. Monthly Surplus
    const monthlySurplus =
        inputs.netMonthlyIncome +
        inputs.rentalIncomeMonthly * (lender.rentalIncomeShare / 100) -
        livingExpensesUsed -
        inputs.existingLoanRepayments -
        inputs.creditCardLimits * (lender.creditCardCommitment / 100);
    
    // 3. Servicing limit
    const assessmentRate = lender.interestRate + lender.assessmentBuffer;
    const servicingLimit = maxPrincipal(monthlySurplus, assessmentRate, inputs.loanTermYears);

    // 4. DTI limit
    const dtiLimit = Math.max(0, inputs.grossAnnualIncome * lender.maxDti - inputs.existingLoanBalances);

    // 5. Lower of two, rounded down to near 1k
    const limitApplied = servicingLimit <= dtiLimit ? 'SERVICING' : 'DTI';
    const lowest = Math.min(servicingLimit, dtiLimit);
    const maxBorrowing = Math.floor(lowest / 1000 + EPSILON) * 1000;

    // 6. Repayment at actual rate
    const repayment = monthlyRepayment(maxBorrowing, lender.interestRate, inputs.loanTermYears);

    return {
        lenderId: lender.id,
        lenderName: lender.name,
        interestRate: lender.interestRate,
        assessmentRate,
        livingExpensesUsed: roundCents(livingExpensesUsed),
        monthlySurplus: roundCents(monthlySurplus),
        servicingLimit: Math.floor(servicingLimit),
        dtiLimit: Math.floor(dtiLimit),
        maxBorrowing,
        limitApplied,
        negativeSurplus: monthlySurplus <= 0,
        monthlyRepayment: roundCents(repayment),
    };
}

export function calculateAll(inputs: ClientInputs, lenders: LenderRules[]): CalculationResult {
    const results = lenders.map((lender) => calculateForLender(inputs, lender));
    const best = Math.max(0, ...results.map((r) => r.maxBorrowing));
    const bestLenderIds =
        best > 0 ? results.filter((r) => r.maxBorrowing === best).map((r) => r.lenderId) : [];
    return { results, bestLenderIds };
}