import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ChatService } from './chat.service.js';
import { ChatRequestDto } from './dto/chat-request.dto.js';

@Controller('chat')
export class ChatController {
    constructor(private readonly chatService: ChatService) {}

    @Post()
    @HttpCode(200)
    chat(@Body() request: ChatRequestDto) {
        return this.chatService.chat(request);
    }
}