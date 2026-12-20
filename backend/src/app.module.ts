import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AppController } from "./app.controller.js";
import { AppService } from "./app.service.js";
import { CalculatorModule } from "./calculator/calculator.module.js";
import { LendersModule } from "./lenders/lenders.module.js";
import { ScenariosModule } from "./scenarios/scenarios.module.js";
import { ChatModule } from "./chat/chat.module.js";
import { PrismaModule } from "./prisma/prisma.module.js";

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule, LendersModule, CalculatorModule, ScenariosModule, ChatModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}