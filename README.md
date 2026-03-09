# DeepSeek API Starter

A production-ready TypeScript client for DeepSeek's Chat API with streaming support, retry logic, and comprehensive error handling.

## Features

- 🚀 Full DeepSeek Chat API support
- 📡 Streaming responses
- 🔄 Automatic retry with exponential backoff
- ⏱️ Request timeout handling
- 📝 TypeScript support
- 🏥 Comprehensive error handling
- 📊 Token usage tracking

## Installation

```bash
npm install deepseek-api-starter
```

## Quick Start

```typescript
import { DeepSeek } from 'deepseek-api-starter';

const client = new DeepSeek({
  apiKey: process.env.DEEPSEEK_API_KEY!
});

const response = await client.chat({
  model: 'deepseek-chat',
  messages: [{ role: 'user', content: 'Hello!' }]
});

console.log(response.choices[0].message.content);
```

## Streaming

```typescript
const stream = await client.chatStream({
  model: 'deepseek-chat',
  messages: [{ role: 'user', content: 'Tell me a story' }]
});

for await (const chunk of stream) {
  process.stdout.write(chunk.choices[0]?.delta?.content || '');
}
```

## License

MIT
