import axios, { AxiosInstance, AxiosRequestConfig, AxiosError } from 'axios';

export interface DeepSeekConfig {
  apiKey: string;
  baseUrl?: string;
  timeout?: number;
  maxRetries?: number;
  retryDelay?: number;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ChatRequest {
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  top_p?: number;
  max_tokens?: number;
  stream?: boolean;
}

export interface ChatResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: {
    index: number;
    message: ChatMessage;
    finish_reason: string;
  }[];
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface StreamChunk {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: {
    index: number;
    delta: Partial<ChatMessage>;
    finish_reason: string | null;
  }[];
}

export class DeepSeekError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public responseData?: any
  ) {
    super(message);
    this.name = 'DeepSeekError';
  }
}

export class DeepSeek {
  private client: AxiosInstance;
  private maxRetries: number;
  private retryDelay: number;

  constructor(config: DeepSeekConfig) {
    this.maxRetries = config.maxRetries ?? 3;
    this.retryDelay = config.retryDelay ?? 1000;

    this.client = axios.create({
      baseURL: config.baseUrl ?? 'https://api.deepseek.com',
      timeout: config.timeout ?? 60000,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`,
      },
    });
  }

  async chat(request: ChatRequest): Promise<ChatResponse> {
    return this.withRetry(() =>
      this.client.post<ChatResponse>('/v1/chat/completions', request)
    );
  }

  async *chatStream(request: ChatRequest): AsyncGenerator<StreamChunk> {
    const response = await this.client.post(
      '/v1/chat/completions',
      { ...request, stream: true },
      { responseType: 'stream' }
    );

    const stream = response.data as any;

    for await (const line of stream) {
      const text = line.toString().trim();
      if (!text || !text.startsWith('data: ')) continue;
      
      const data = text.slice(6);
      if (data === '[DONE]') break;

      try {
        yield JSON.parse(data) as StreamChunk;
      } catch {
        continue;
      }
    }
  }

  private async withRetry<T>(
    fn: () => Promise<any>,
    attempt: number = 0
  ): Promise<T> {
    try {
      const response = await fn();
      return response.data;
    } catch (error) {
      if (attempt >= this.maxRetries) {
        throw this.handleError(error as AxiosError);
      }

      const delay = this.retryDelay * Math.pow(2, attempt);
      await new Promise(resolve => setTimeout(resolve, delay));
      
      return this.withRetry(fn, attempt + 1);
    }
  }

  private handleError(error: AxiosError): DeepSeekError {
    if (error.response) {
      const data = error.response.data as any;
      return new DeepSeekError(
        data?.error?.message ?? error.message,
        error.response.status,
        data
      );
    }
    return new DeepSeekError(error.message);
  }
}
