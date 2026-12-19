import { Module } from "@nestjs/common";
import { CalculatorModule } from "../calculator/calculator.module.js";
import { ScenariosController } from "./scenarios.controller.js";
import { ScenariosService } from "./scenarios.service.js";

@Module({
    imports: [CalculatorModule],
    controllers: [ScenariosController],
    providers: [ScenariosService],
})
export class ScenariosModule {}