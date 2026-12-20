import { Type } from 'class-transformer';
import {
    ArrayMaxSize,
    ArrayMinSize,
    IsArray,
    IsIn,
    IsNotEmpty,
    IsString,
    MaxLength,
    Validate,
    ValidateNested
} from 'class-validator';
import { ClientInputsDto } from '../../calculator/dto/client-inputs.dto.js';

export class ChatMessageDto {
    @IsIn(['user', 'assistant'], { message: 'Role must be user or assistant' })
    role: 'user' | 'assistant';

    @IsString()
    @IsNotEmpty({ message: 'Message cannot be empty' })
    @MaxLength(2000, { message: 'Message cannot be longer than 2000 characters' })
    content: string;
}

export class ChatRequestDto {
    @ValidateNested()
    @Type(() => ClientInputsDto)
    inputs: ClientInputsDto;

    @IsArray()
    @ArrayMinSize(1, { message: 'Send at least one message' })
    @ArrayMaxSize(20, { message: 'Conversation is too long, please start a new one' })
    @ValidateNested({ each: true })
    @Type(() => ChatMessageDto)
    messages: ChatMessageDto[];
}