import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { CalculatorService } from './calculator.service.js';
import { ClientInputsDto } from './dto/client-inputs.dto.js';

@Controller('calculate')
export class CalculatorController {
    constructor(private readonly calculatorService: CalculatorService) {}

    @Post()
    @HttpCode(200)
    calculate(@Body() inputs: ClientInputsDto) {
        return this.calculatorService.calculate(inputs);
    }
}