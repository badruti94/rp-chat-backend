import { HttpService } from '@nestjs/axios';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import {
  AbstractNineRouterService,
  ChatCompletionMessage,
  NineRouterModel,
} from 'src/Aplications/service/ninerouter';

@Injectable()
export class NineRouterHttpService extends AbstractNineRouterService {
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    super();
  }

  private baseUrl() {
    const base = this.configService.get<string>(
      'NINEROUTER_BASE',
      'http://127.0.0.1:20128/v1',
    );
    return base.replace(/\/$/, '');
  }

  private authHeaders(): Record<string, string> {
    const key = this.configService.get<string>('NINEROUTER_API_KEY', '');
    if (!key) return {};
    return { Authorization: 'Bearer ' + key };
  }

  async listModels(): Promise<NineRouterModel[]> {
    const url = `${this.baseUrl()}/models`;

    try {
      const response = await firstValueFrom(
        this.httpService.get<{ data?: NineRouterModel[] }>(url, {
          headers: this.authHeaders(),
        }),
      );
      return response.data?.data ?? [];
    } catch {
      throw new ServiceUnavailableException('9Router tidak merespons');
    }
  }

  async completeChat(
    messages: ChatCompletionMessage[],
    model: string,
  ): Promise<string> {
    const url = `${this.baseUrl()}/chat/completions`;

    try {
      const response = await firstValueFrom(
        this.httpService.post<{
          choices?: Array<{ message?: { content?: string } }>;
        }>(
          url,
          { model, messages, stream: false },
          { headers: this.authHeaders(), timeout: 180000 },
        ),
      );
      return response.data?.choices?.[0]?.message?.content ?? '';
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'unknown error';
      throw new ServiceUnavailableException(
        `9Router tidak merespons: ${detail}`,
      );
    }
  }

  async *streamChat(
    messages: ChatCompletionMessage[],
    model: string,
    signal?: AbortSignal,
  ): AsyncGenerator<string, void, unknown> {
    const url = `${this.baseUrl()}/chat/completions`;

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...this.authHeaders(),
        },
        body: JSON.stringify({
          model,
          messages,
          stream: true,
        }),
        signal,
      });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') throw error;
      throw new ServiceUnavailableException('9Router tidak merespons');
    }

    if (!response.ok) {
      const body = await response.text();
      throw new ServiceUnavailableException(
        `9Router gagal (${response.status}): ${body.slice(0, 300)}`,
      );
    }

    if (!response.body) {
      throw new ServiceUnavailableException('9Router tidak mengirim stream');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const chunks = buffer.split('\n');
      buffer = chunks.pop() ?? '';

      for (const line of chunks) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const payload = trimmed.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;

        try {
          const json = JSON.parse(payload) as {
            choices?: Array<{ delta?: { content?: string } }>;
          };
          const token = json.choices?.[0]?.delta?.content;
          if (token) yield token;
        } catch {
          /* empty */
        }
      }
    }
  }
}
