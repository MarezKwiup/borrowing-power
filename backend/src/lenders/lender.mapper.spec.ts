import { Prisma, type Lender } from '@prisma/client';
import { toLenderRules } from './lender.mapper.js';

describe('toLenderRules', () => {
  it('converts Decimal columns to plain numbers', () => {
    const row: Lender = {
      id: 'b',
      name: 'Lender B',
      interestRate: new Prisma.Decimal('5.89'),
      assessmentBuffer: new Prisma.Decimal('3.00'),
      rentalIncomeShare: new Prisma.Decimal('75.00'),
      creditCardCommitment: new Prisma.Decimal('3.80'),
      minLivingSingle: 2700,
      minLivingCouple: 4000,
      minLivingPerDependant: 1000,
      maxDti: new Prisma.Decimal('7.00'),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    expect(toLenderRules(row)).toEqual({
      id: 'b',
      name: 'Lender B',
      interestRate: 5.89,
      assessmentBuffer: 3,
      rentalIncomeShare: 75,
      creditCardCommitment: 3.8,
      minLivingSingle: 2700,
      minLivingCouple: 4000,
      minLivingPerDependant: 1000,
      maxDti: 7,
    });
  });
});