import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { CalculatorService } from '../calculator/calculator.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ScenariosService } from './scenarios.service.js';

const inputs = {
  applicantType: 'SINGLE' as const,
  dependants: 0,
  netMonthlyIncome: 7500,
  grossAnnualIncome: 130000,
  rentalIncomeMonthly: 0,
  declaredLivingExpenses: 2200,
  existingLoanRepayments: 0,
  existingLoanBalances: 0,
  creditCardLimits: 10000,
  loanTermYears: 30,
};
const calculated = { results: [], bestLenderIds: ['c'] };
const stored = { id: 's1', name: 'Smith', inputs, results: calculated };

describe('ScenariosService', () => {
  let service: ScenariosService;
  const prisma = {
    scenario: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };
  const calculator = { calculate: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    calculator.calculate.mockResolvedValue(calculated);
    prisma.scenario.findUnique.mockResolvedValue(stored);

    const moduleRef = await Test.createTestingModule({
      providers: [
        ScenariosService,
        { provide: PrismaService, useValue: prisma },
        { provide: CalculatorService, useValue: calculator },
      ],
    }).compile();
    service = moduleRef.get(ScenariosService);
  });

  it('calculates results on the server when creating', async () => {
    await service.create({ name: 'Smith', inputs });
    expect(calculator.calculate).toHaveBeenCalledWith(inputs);
    expect(prisma.scenario.create).toHaveBeenCalledWith({
      data: { name: 'Smith', inputs, results: calculated },
    });
  });

  it('throws NotFoundException for a missing scenario', async () => {
    prisma.scenario.findUnique.mockResolvedValue(null);
    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
  });

  it('recalculates when inputs change', async () => {
    const newInputs = { ...inputs, creditCardLimits: 5000 };
    await service.update('s1', { inputs: newInputs });
    expect(calculator.calculate).toHaveBeenCalledWith(newInputs);
    expect(prisma.scenario.update).toHaveBeenCalledWith({
      where: { id: 's1' },
      data: { inputs: newInputs, results: calculated },
    });
  });

  it('does not recalculate when only the name changes', async () => {
    await service.update('s1', { name: 'Smith v2' });
    expect(calculator.calculate).not.toHaveBeenCalled();
    expect(prisma.scenario.update).toHaveBeenCalledWith({
      where: { id: 's1' },
      data: { name: 'Smith v2' },
    });
  });

  it('does not delete a scenario that does not exist', async () => {
    prisma.scenario.findUnique.mockResolvedValue(null);
    await expect(service.remove('missing')).rejects.toThrow(NotFoundException);
    expect(prisma.scenario.delete).not.toHaveBeenCalled();
  });
});