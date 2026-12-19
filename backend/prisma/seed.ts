import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const lenders = [
  {
    name: 'Lender A', interestRate: 6.09, assessmentBuffer: 3.0, rentalIncomeShare: 80,
    creditCardCommitment: 3.0, minLivingSingle: 2500, minLivingCouple: 3700,
    minLivingPerDependant: 900, maxDti: 6,
  },
  {
    name: 'Lender B', interestRate: 5.89, assessmentBuffer: 3.0, rentalIncomeShare: 75,
    creditCardCommitment: 3.8, minLivingSingle: 2700, minLivingCouple: 4000,
    minLivingPerDependant: 1000, maxDti: 7,
  },
  {
    name: 'Lender C', interestRate: 6.29, assessmentBuffer: 2.5, rentalIncomeShare: 85,
    creditCardCommitment: 3.0, minLivingSingle: 2400, minLivingCouple: 3500,
    minLivingPerDependant: 800, maxDti: 6,
  },
];

async function main() {
    for (const lender of lenders) {
        await prisma.lender.upsert({
            where: { name: lender.name },
            update: lender,
            create: lender,
        });
    }
    console.log(`Seeded ${lenders.length} lenders`);
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(() => prisma.$disconnect());