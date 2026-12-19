import { Injectable, NotFoundException } from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import { CalculatorService } from "../calculator/calculator.service.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateScenarioDto } from "./dto/create-scenario.dto.js";
import { UpdateScenarioDto } from "./dto/update-scenario.dto.js";

const toJson = (value: unknown) => value as Prisma.InputJsonValue;

@Injectable()
export class ScenariosService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly calculator: CalculatorService,
    ) {}

    async create(dto: CreateScenarioDto) {
        const results = await this.calculator.calculate(dto.inputs);
        return this.prisma.scenario.create({
            data: {
                name: dto.name,
                inputs: toJson(dto.inputs),
                results: toJson(results)
            },
        });
    }

    findAll() {
        return this.prisma.scenario.findMany({
            orderBy: { updatedAt: 'desc' },
            take: 100,
        });
    }

    async findOne(id: string) {
        const scenario = await this.prisma.scenario.findUnique({ where: { id  }});
        if (!scenario) {
            throw new NotFoundException(`Scenario ${id} not found`);
        }
        return scenario;
    }

    async update(id: string, dto: UpdateScenarioDto) {
        await this.findOne(id);

        const data: Prisma.ScenarioUpdateInput = {};
        if (dto.name !== undefined) data.name = dto.name;
        if (dto.inputs !== undefined) {
            data.inputs = toJson(dto.inputs);
            data.results = toJson(await this.calculator.calculate(dto.inputs));
        }

        return this.prisma.scenario.update({ where: { id }, data });
    }

    async remove(id: string) {
        await this.findOne(id);
        await this.prisma.scenario.delete({ where: { id }});
    }
}