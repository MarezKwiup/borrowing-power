import type Anthropic from "@anthropic-ai/sdk";

const amount = (description: string) => ({ type: 'number', minimum: 0, description });

export const CALCULATE_TOOL = 'calculate_borrowing_power';
export const LENDER_RULES_TOOL = 'get_lender_rules';

export const tools: Anthropic.Tool[] = [
    {
        name: CALCULATE_TOOL,
        description:
            "Run the borrowing power calculator for every lender. Pass only the inputs that change from the client's current inputs; pass an empty object to get the current results. Returns each lender's maximum borrowing, the limit that applied, the monthly repayment and the breakdown.",
        input_schema: {
            type: 'object',
            properties: {
                applicantType: { type: 'string', enum: ['SINGLE', 'COUPLE'] },
                dependants: { type: 'integer', minimum: 0 },
                netMonthlyIncome: amount('Net (after-tax) monthly income of all applicants'),
                grossAnnualIncome: amount('Gross annual income of all applicants'),
                rentalIncomeMonthly: amount('Monthly rental income from investment properties'),
                declaredLivingExpenses: amount('Declared monthly living expenses'),
                existingLoanRepayments: amount('Total monthly repayments on existing loans'),
                existingLoanBalances: amount('Total balance of existing loans'),
                creditCardLimits: amount('Total credit card limits'),
                loanTermYears: { type: 'integer', minimum: 1, maximum: 40 },
            },
            additionalProperties: false,
        },
    },
    {
        name: LENDER_RULES_TOOL,
        description: 
            "Get each lender's rules: interest rate, assessment buffer, share of rental income counted, credit card commitment, minimum living expenses and maximum debt-to-income multiple. All percentages are percent values (80 means 80%).",
        input_schema: {
            type: 'object',
            properties: {},
            additionalProperties: false,
        },
    }
];