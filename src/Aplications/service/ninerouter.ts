export type NineRouterModel = {
  id: string;
  object?: string;
  capabilities?: Record<string, unknown>;
};

export type ChatCompletionMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

export abstract class AbstractNineRouterService {
  abstract listModels(): Promise<NineRouterModel[]>;
  abstract streamChat(
    messages: ChatCompletionMessage[],
    model: string,
    signal?: AbortSignal,
  ): AsyncGenerator<string, void, unknown>;
  abstract completeChat(
    messages: ChatCompletionMessage[],
    model: string,
  ): Promise<string>;
}
