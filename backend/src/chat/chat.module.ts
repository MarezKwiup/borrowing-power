import { Module } from "@nestjs/common";
import { CalculatorModule } from "../calculator/calculator.module.js";
import { LendersModule } from "../lenders/lenders.module.js";
import { anthropicProvider } from "./anthropic.provider.js";
import { ChatController } from "./chat.controller.js";
import { ChatService } from "./chat.service.js";

@Module({
    imports: [CalculatorModule, LendersModule],
    controllers: [ChatController],
    providers: [anthropicProvider, ChatService],
})
export class ChatModule {}