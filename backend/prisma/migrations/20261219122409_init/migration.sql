-- CreateTable
CREATE TABLE "lenders" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "interestRate" DECIMAL(5,2) NOT NULL,
    "assessmentBuffer" DECIMAL(5,2) NOT NULL,
    "rentalIncomeShare" DECIMAL(5,2) NOT NULL,
    "creditCardCommitment" DECIMAL(5,2) NOT NULL,
    "minLivingSingle" INTEGER NOT NULL,
    "minLivingCouple" INTEGER NOT NULL,
    "minLivingPerDependant" INTEGER NOT NULL,
    "maxDti" DECIMAL(4,2) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lenders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scenarios" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "inputs" JSONB NOT NULL,
    "results" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "scenarios_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "lenders_name_key" ON "lenders"("name");
