import Anthropic from '@anthropic-ai/sdk';
import { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export const ANTHROPIC_CLIENT = Symbol('ANTHROPIC_CLIENT');

export const anthropicProvider: Provider = {
    provide: ANTHROPIC_CLIENT,
    inject: [ConfigService],
    useFactory: (config: ConfigService): Anthropic | null => {
        const apiKey = config.get<string>('ANTHROPIC_API_KEY');
        if (!apiKey) return null;
        return new Anthropic({ apiKey, timeout: 30_000, maxRetries: 1 });
    },
};
