import type { CalculationResult, ChatMessage, ClientInputs, Scenario, ToolCall } from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export class ApiError extends Error {
    constructor(
        message: string,
        public readonly status: number,
        public readonly details: string[] = [],
    ) {
        super(message);
    }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
    let response: Response;
    try {
        response = await fetch(`${API_URL}${path}`, {
            ...init,
            headers: {
                'Content-Type': 'application/json',
                ...init?.headers
            }
        });
    } catch {
        throw new ApiError(`Cannot reach the server. Check your connection and try again`, 0);
    }

    if (!response.ok) {
        const body = await response.json().catch(() => null);
        const details: string[] = Array.isArray(body?.message)
            ? body.message
            : body?.message
                ? [body.message]
                : [];
        throw new ApiError(details[0] ?? `Request failed (${response.status})`, response.status, details);
    }

    if (response.status === 204) return undefined as T;
    return response.json() as Promise<T>;
}

export const api = {
    calculate: (inputs: ClientInputs) =>
        request<CalculationResult>('/calculate', { method: 'POST', body: JSON.stringify(inputs) }),

    listScenarios: () => request<Scenario[]>('/scenarios'),

    getScenario: (id: string) => request<Scenario>(`/scenarios/${id}`),

    createScenario: (name: string, inputs: ClientInputs) =>
        request<Scenario>('/scenarios', { method: 'POST', body: JSON.stringify({ name, inputs }) }),

    updateScenario: (id: string, data: { name?: string; inputs?: ClientInputs }) =>
        request<Scenario>(`/scenarios/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),

    deleteScenario: (id: string) => request<void>(`/scenarios/${id}`, { method: 'DELETE' }),

    chat: (inputs: ClientInputs, messages: Pick<ChatMessage, 'role' | 'content'>[]) =>
        request<{ reply: string; toolCalls: ToolCall[] }>('/chat', {
        method: 'POST',
        body: JSON.stringify({ inputs, messages }),
        }),
};