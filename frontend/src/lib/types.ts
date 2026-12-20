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

export type NumericField = Exclude<keyof ClientInputs, 'applicantType'>;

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
    limitApplied: 'SERVICING' | 'DTI';
    negativeSurplus: boolean;
    monthlyRepayment: number;
}

export interface CalculationResult {
    results: LenderResult[];
    bestLenderIds: string[];
}

export interface Scenario {
    id: string;
    name: string;
    inputs: ClientInputs;
    results: CalculationResult;
    createdAt: string;
    updatedAt: string;
}

export interface ToolCall {
    tool: string;
    input: Partial<ClientInputs>;
    result: unknown;
    isError: boolean;
}

export interface ChatMessage {
    role: 'user' | 'assistant';
    content: string;
    toolCalls?: ToolCall[];
    isError?: boolean;
}

