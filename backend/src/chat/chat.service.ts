import Anthropic from "@anthropic-ai/sdk";
import {
    BadRequestException,
    Inject,
    Injectable,
    Logger,
    ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from "@nestjs/config";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { CalculatorService } from "../calculator/calculator.service.js";
import { ClientInputs } from "../calculator/calculator.types.js";
import { ClientInputsDto } from "../calculator/dto/client-inputs.dto.js";
import { LendersService } from "../lenders/lenders.service.js";
import { ANTHROPIC_CLIENT } from "./anthropic.provider.js";
import { buildSystemPrompt, PROMPT_VERSION } from "./chat.prompt.js";
import { CALCULATE_TOOL, LENDER_RULES_TOOL, tools } from "./chat.tools.js";
import { ChatRequestDto } from "./dto/chat-request.dto.js";

const MAX_TOOL_ROUNDS = 6;
const DEFAULT_MODEL = 'claude-sonnet-5-5';

export interface ToolCallRecord {
    tool: string;
    input: Record<string, unknown>;
    result: unknown;
    isError: boolean;
}

export interface ChatResponse {
    reply: string;
    toolCalls: ToolCallRecord[];
}

@Injectable()
export class ChatService {
    private readonly logger = new Logger(ChatService.name);
    private readonly model: string;

    constructor(
        @Inject(ANTHROPIC_CLIENT) private readonly client: Anthropic | null,
        private readonly calculator: CalculatorService,
        private readonly lenders: LendersService,
        config: ConfigService
    ) {
        this.model = config.get<string>('ANTHROPIC_MODEL') ?? DEFAULT_MODEL;
    }

    async chat(request: ChatRequestDto): Promise<ChatResponse> {
        if (!this.client) {
            throw new ServiceUnavailableException('The AI assistant is not configured.');
        }
        if (request.messages.at(-1)?.role !== 'user') {
            throw new BadRequestException('The last message must be from user');
        }

        const started = Date.now();
        const toolCalls: ToolCallRecord[] = [];
        const usage = { input: 0, output: 0 };
        const messages: Anthropic.MessageParam[] = request.messages.map((m) => ({
            role: m.role,
            content: m.content
        }));

        try {
            for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
                const response = await this.client.messages.create({
                    model: this.model,
                    max_tokens: 1024,
                    system: buildSystemPrompt(request.inputs),
                    tools,
                    messages,
                });
                usage.input += response.usage.input_tokens;
                usage.output += response.usage.output_tokens;

                if (response.stop_reason !== 'tool_use') {
                    const reply = response.content
                    .filter((block): block is Anthropic.TextBlock => block.type === 'text')
                    .map((block) => block.text)
                    .join('\n')
                    .trim();
                    return { reply: reply || 'Sorry, I could not answer that.', toolCalls };
                }

                messages.push({ role: 'assistant', content: response.content });
                const results: Anthropic.ToolResultBlockParam[] = [];
                for (const block of response.content) {
                    if (block.type !== 'tool_use') continue;
                    const record = await this.runTool(block.name, block.input, request.inputs);
                    toolCalls.push(record);
                    results.push({
                        type: 'tool_result',
                        tool_use_id: block.id,
                        content: JSON.stringify(record.result),
                        is_error: record.isError,
                    })
                }
                messages.push({ role: 'user', content: results });
            }

            return {
                reply: 'That question needed too many calculations. Please ask something more specific.',
                toolCalls
            };
        } catch (err) {
            throw this.toFriendlyError(err);
        } finally {
            this.logger.log(
                JSON.stringify({
                event: 'ai_call',
                promptVersion: PROMPT_VERSION,
                model: this.model,
                toolsCalled: toolCalls.map((c) => c.tool),
                durationMs: Date.now() - started,
                inputTokens: usage.input,
                outputTokens: usage.output,
                }),
            );
        }
    }

    private async runTool(
        name: string,
        rawInput: unknown,
        baseInputs: ClientInputs,
    ): Promise<ToolCallRecord> {
        const input = (rawInput ?? {}) as Record<string, unknown>;

        if (name === LENDER_RULES_TOOL) {
            return { tool: name, input, result: await this.lenders.findActive(), isError: false };
        }

        if (name === CALCULATE_TOOL) {
            const merged = plainToInstance(ClientInputsDto, { ...baseInputs, ...input });
            const errors = await validate(merged, { whitelist: true, forbidNonWhitelisted: true });
            if (errors.length > 0) {
                const messages = errors.flatMap((e) => Object.values(e.constraints ?? {}));
                return { tool: name, input, result: { error: messages }, isError: true };
            } 
            const result = await this.calculator.calculate(merged);
            return { tool: name, input, result, isError: false };
        }

        return { tool: name, input, result: { error: `Unknown tool ${name}`}, isError: true };
    }

    private toFriendlyError(error: unknown) {
        if (error instanceof Anthropic.APIConnectionTimeoutError) {
        this.logger.warn('AI request timed out');
        return new ServiceUnavailableException(
            'The AI assistant is taking too long to respond. The calculator still works; please try again.',
        );
        }
        if (error instanceof Anthropic.APIError) {
        this.logger.warn(`AI request failed: ${error.name} (status ${error.status ?? 'none'})`);
        return new ServiceUnavailableException(
            'The AI assistant is unavailable right now. The calculator still works; please try again shortly.',
        );
        }
        return error;
    }
}