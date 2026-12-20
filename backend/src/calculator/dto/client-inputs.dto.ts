import { IsIn, IsInt, IsNumber, IsOptional, Max, Min, registerDecorator, type ValidationArguments } from 'class-validator';
import type { ApplicantType, ClientInputs } from '../calculator.types.js';

// Generous upper bound to reject typos like an extra few zeros
const MAX_AMOUNT = 100_000_000;
const money = { allowNaN: false, allowInfinity: false, maxDecimalPlaces: 2 };

/** After-tax income can't be more than pre-tax income: net monthly × 12 must not exceed gross annual. */
function NotMoreThanGrossIncome() {
  return (object: object, propertyName: string) =>
    registerDecorator({
      name: 'notMoreThanGrossIncome',
      target: object.constructor,
      propertyName,
      options: { message: 'Net monthly income × 12 cannot be more than gross annual income' },
      validator: {
        validate(value: unknown, args: ValidationArguments) {
          const gross = (args.object as ClientInputsDto).grossAnnualIncome;
          // Leave type errors to the other validators
          if (typeof value !== 'number' || typeof gross !== 'number') return true;
          return value * 12 <= gross;
        },
      },
    });
}

export class ClientInputsDto implements ClientInputs {
  @IsIn(['SINGLE', 'COUPLE'], { message: 'Applicant type must be SINGLE or COUPLE' })
  applicantType: ApplicantType;

  @IsInt({ message: 'Dependants must be a whole number' })
  @Min(0, { message: 'Dependants cannot be negative' })
  @Max(20, { message: 'Dependants cannot be more than 20' })
  dependants: number;

  @IsNumber(money, { message: 'Net monthly income must be a number' })
  @Min(0, { message: 'Net monthly income cannot be negative' })
  @Max(MAX_AMOUNT, { message: 'Net monthly income looks too large' })
  @NotMoreThanGrossIncome()
  netMonthlyIncome: number;

  @IsNumber(money, { message: 'Gross annual income must be a number' })
  @Min(0, { message: 'Gross annual income cannot be negative' })
  @Max(MAX_AMOUNT, { message: 'Gross annual income looks too large' })
  grossAnnualIncome: number;

  @IsNumber(money, { message: 'Rental income must be a number' })
  @Min(0, { message: 'Rental income cannot be negative' })
  @Max(MAX_AMOUNT, { message: 'Rental income looks too large' })
  rentalIncomeMonthly: number;

  @IsNumber(money, { message: 'Living expenses must be a number' })
  @Min(0, { message: 'Living expenses cannot be negative' })
  @Max(MAX_AMOUNT, { message: 'Living expenses look too large' })
  declaredLivingExpenses: number;

  @IsNumber(money, { message: 'Existing loan repayments must be a number' })
  @Min(0, { message: 'Existing loan repayments cannot be negative' })
  @Max(MAX_AMOUNT, { message: 'Existing loan repayments look too large' })
  existingLoanRepayments: number;

  @IsNumber(money, { message: 'Existing loan balances must be a number' })
  @Min(0, { message: 'Existing loan balances cannot be negative' })
  @Max(MAX_AMOUNT, { message: 'Existing loan balances look too large' })
  existingLoanBalances: number;

  @IsNumber(money, { message: 'Credit card limits must be a number' })
  @Min(0, { message: 'Credit card limits cannot be negative' })
  @Max(MAX_AMOUNT, { message: 'Credit card limits look too large' })
  creditCardLimits: number;

  @IsOptional()
  @IsInt({ message: 'Loan term must be a whole number of years' })
  @Min(1, { message: 'Loan term must be at least 1 year' })
  @Max(40, { message: 'Loan term cannot be more than 40 years' })
  loanTermYears: number = 30;
}