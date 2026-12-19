export type ApplicantType = 'SINGLE' | 'COUPLE';

export interface ClientInputs {
    applicantType: ApplicantType;
    dependants: number;
    netMonthlyIncome: number;
    grossAnnualIncome: number;
    rentalIncomeMonthly: number;
    declaredLivingExpenses: number;
    existingLoanRepayments: number;
    existingLoanBalances: number;
    creditCardLimits: number;
    loanTermYears: number;
}

/** All percentages are stored as percent values, e.g. 6.09 means 6.09% */
export interface LenderRules {
    id: string;
    name: string;
    interestRate: number;
    assessmentBuffer: number;
    rentalIncomeShare: number;
    creditCardCommitment: number;
    minLivingSingle: number;
    minLivingCouple: number;
    minLivingPerDependant: number;
    maxDti: number;
}

export type LimitApplied = 'SERVICING' | 'DTI';

export interface LenderResult {
    lenderId: string;
    lenderName: string;
    interestRate: number;
    assessmentRate: number;
    livingExpensesUsed: number;
    monthlySurplus: number;
    servicingLimit: number;
    dtiLimit: number;
    maxBorrowing: number;
    limitApplied: LimitApplied;
    negativeSurplus: boolean;
    monthlyRepayment: number;
}

export interface CalculationResult {
    results: LenderResult[];
    bestLenderIds: string[];
}