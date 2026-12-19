import { Injectable } from "@nestjs/common";
import { LendersService } from "../lenders/lenders.service.js";
import { calculateAll } from "./calculator.js";
import { CalculationResult, ClientInputs } from "./calculator.types.js";

@Injectable()
export class CalculatorService {
    constructor(private readonly lendersService: LendersService) {}

    async calculate(input: ClientInputs): Promise<CalculationResult> {
        const lenders = await this.lendersService.findActive();
        return calculateAll(input, lenders);
    }
}