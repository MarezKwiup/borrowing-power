import type { Lender } from "@prisma/client";
import { LenderRules } from "../calculator/calculator.types.js";

/** Prisma returns DECIMAL columns as Decimal objects; the calculator works with plain numbers. */
export function toLenderRules(lender: Lender): LenderRules {
    return {
        id: lender.id,
        name: lender.name,
        interestRate: Number(lender.interestRate),
        assessmentBuffer: Number(lender.assessmentBuffer),
        rentalIncomeShare: Number(lender.rentalIncomeShare),
        creditCardCommitment: Number(lender.creditCardCommitment),
        minLivingSingle: lender.minLivingSingle,
        minLivingCouple: lender.minLivingCouple,
        minLivingPerDependant: lender.minLivingPerDependant,
        maxDti: Number(lender.maxDti),
    };
}