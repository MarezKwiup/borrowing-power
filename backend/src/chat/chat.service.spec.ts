import Anthropic from '@anthropic-ai/sdk';
import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { CalculatorService } from '../calculator/calculator.service.js';
import { LendersService } from '../lenders/lenders.service.js';
import { ANTHROPIC_CLIENT } from './anthropic.provider.js';
import { ChatService } from './chat.service.js';

const inputs = {
  applicantType: 'COUPLE' as const,
  dependants: 2,
  netMonthlyIncome: 12800,
  grossAnnualIncome: 160000,
  rentalIncomeMonthly: 2400,
  declaredLivingExpenses: 4500,
  existingLoanRepayments: 650,
  existingLoanBalances: 25000,
  creditCardLimits: 15000,
  loanTermYears: 30,
};
const question = { inputs, messages: [{ role: 'user' as const, content: 'What if they paid off the car loan?' }] };
const calculated = { results: [], bestLenderIds: ['b'] };

const usage = { input_tokens: 100, output_tokens: 50 };
const toolUseResponse = (input: object) => ({
  stop_reason: 'tool_use',
  usage,
  content: [{ type: 'tool_use', id: 'tool_1', name: 'calculate_borrowing_power', input }],
});
const textResponse = (text: string) => ({
  stop_reason: 'end_turn',
  usage,
  content: [{ type: 'text', text }],
});

async function makeService(client: unknown) {
  const calculator = { calculate: vi.fn().mockResolvedValue(calculated) };
  const lenders = { findActive: vi.fn().mockResolvedValue([]) };
  const moduleRef = await Test.createTestingModule({
    providers: [
      ChatService,
      { provide: ANTHROPIC_CLIENT, useValue: client },
      { provide: CalculatorService, useValue: calculator },
      { provide: LendersService, useValue: lenders },
      { provide: ConfigService, useValue: { get: () => undefined } },
    ],
  }).compile();
  return { service: moduleRef.get(ChatService), calculator };
}

describe('ChatService', () => {
  it('runs the calculator for tool calls, using the base inputs plus the changes', async () => {
    const create = vi
      .fn()
      .mockResolvedValueOnce(toolUseResponse({ existingLoanRepayments: 0, existingLoanBalances: 0 }))
      .mockResolvedValueOnce(textResponse('Lender B: $1,000,000 (Servicing limit)'));
    const { service, calculator } = await makeService({ messages: { create } });

    const response = await service.chat(question);

    expect(calculator.calculate).toHaveBeenCalledWith(
      expect.objectContaining({ ...inputs, existingLoanRepayments: 0, existingLoanBalances: 0 }),
    );
    expect(response.reply).toBe('Lender B: $1,000,000 (Servicing limit)');
    expect(response.toolCalls).toEqual([
      {
        tool: 'calculate_borrowing_power',
        input: { existingLoanRepayments: 0, existingLoanBalances: 0 },
        result: calculated,
        isError: false,
      },
    ]);

    // The tool result goes back to the model in the second request
    const secondRequest = create.mock.calls[1][0];
    const toolResult = secondRequest.messages.at(-1).content[0];
    expect(toolResult).toMatchObject({ type: 'tool_result', tool_use_id: 'tool_1', is_error: false });
  });

  it('sends validation errors back to the model instead of calculating', async () => {
    const create = vi
      .fn()
      .mockResolvedValueOnce(toolUseResponse({ netMonthlyIncome: -100 }))
      .mockResolvedValueOnce(textResponse('Income cannot be negative.'));
    const { service, calculator } = await makeService({ messages: { create } });

    const response = await service.chat(question);

    expect(calculator.calculate).not.toHaveBeenCalled();
    expect(response.toolCalls[0].isError).toBe(true);
    const toolResult = create.mock.calls[1][0].messages.at(-1).content[0];
    expect(toolResult.is_error).toBe(true);
  });

  it('returns a clear 503 when the API is down', async () => {
    const create = vi.fn().mockRejectedValue(new Anthropic.APIConnectionError({ message: 'down' }));
    const { service } = await makeService({ messages: { create } });
    await expect(service.chat(question)).rejects.toThrow(ServiceUnavailableException);
  });

  it('returns a clear 503 on timeout', async () => {
    const create = vi.fn().mockRejectedValue(new Anthropic.APIConnectionTimeoutError());
    const { service } = await makeService({ messages: { create } });
    await expect(service.chat(question)).rejects.toThrow(/taking too long/);
  });

  it('returns a 503 when no API key is configured', async () => {
    const { service } = await makeService(null);
    await expect(service.chat(question)).rejects.toThrow(/not configured/);
  });

  it('rejects a conversation that does not end with a user message', async () => {
    const { service } = await makeService({ messages: { create: vi.fn() } });
    await expect(
      service.chat({ inputs, messages: [{ role: 'assistant', content: 'Hi' }] }),
    ).rejects.toThrow(/last message/);
  });

  it('stops after too many tool rounds', async () => {
    const create = vi.fn().mockResolvedValue(toolUseResponse({}));
    const { service } = await makeService({ messages: { create } });
    const response = await service.chat(question);
    expect(create).toHaveBeenCalledTimes(6);
    expect(response.reply).toMatch(/too many calculations/);
  });
});