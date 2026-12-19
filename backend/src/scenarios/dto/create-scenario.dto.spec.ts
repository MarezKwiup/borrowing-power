import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateScenarioDto } from './create-scenario.dto.js';

const inputs = {
  applicantType: 'SINGLE',
  dependants: 0,
  netMonthlyIncome: 7500,
  grossAnnualIncome: 130000,
  rentalIncomeMonthly: 0,
  declaredLivingExpenses: 2200,
  existingLoanRepayments: 0,
  existingLoanBalances: 0,
  creditCardLimits: 10000,
};

describe('CreateScenarioDto', () => {
  it('accepts a name and valid inputs', async () => {
    const dto = plainToInstance(CreateScenarioDto, { name: 'Smith', inputs });
    expect(await validate(dto)).toHaveLength(0);
  });

  it('rejects an empty name', async () => {
    const dto = plainToInstance(CreateScenarioDto, { name: '', inputs });
    const errors = await validate(dto);
    expect(errors[0].constraints).toHaveProperty('isNotEmpty');
  });

  it('validates the nested inputs too', async () => {
    const dto = plainToInstance(CreateScenarioDto, {
      name: 'Smith',
      inputs: { ...inputs, netMonthlyIncome: -1 },
    });
    const errors = await validate(dto);
    expect(errors[0].property).toBe('inputs');
    expect(errors[0].children?.[0].constraints?.min).toBe('Net monthly income cannot be negative');
  });
});