import { Injectable } from "@nestjs/common";
import { LenderRules } from "../calculator/calculator.types.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { toLenderRules } from "./lender.mapper.js";

@Injectable()
export class LendersService {
    constructor(private readonly prisma: PrismaService) {}

    async findActive(): Promise<LenderRules[]> {
        const lenders = await this.prisma.lender.findMany({
            where: { isActive: true },
            orderBy: { name: 'asc' },
        });
        return lenders.map(toLenderRules);
    }
}