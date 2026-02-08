import { LLMProvider, LLMUsage } from './types'
import { logger } from '@/lib/logger'

// Qwen-Turbo 定价：输入 ¥2/M tokens，输出 ¥6/M tokens
const INPUT_PRICE_PER_TOKEN = 2 / 1_000_000
const OUTPUT_PRICE_PER_TOKEN = 6 / 1_000_000
const API_URL = 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions'

export class QwenProvider implements LLMProvider {
  name = 'qwen-turbo'

  private getApiKey(): string {
    const key = process.env.QWEN_API_KEY
    if (!key) throw new Error('QWEN_API_KEY 未配置')
    return key
  }

  async streamAnalysis(
    prompt: string,
    systemPrompt: string,
    onChunk: (chunk: string) => void
  ): Promise<LLMUsage> {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.getApiKey()}`,
      },
      body: JSON.stringify({
        model: 'qwen-turbo',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
        stream: true,
        temperature: 0.3,
        max_tokens: 1024,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      logger.error({ status: response.status, errorText }, 'Qwen API 错误')
      throw new Error(`Qwen API error: ${response.status}`)
    }

    const reader = response.body?.getReader()
    if (!reader) throw new Error('无法读取响应流')

    const decoder = new TextDecoder()
    let usage: LLMUsage = { inputTokens: 0, outputTokens: 0, cost: 0 }
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed || !trimmed.startsWith('data: ')) continue
        const data = trimmed.slice(6)
        if (data === '[DONE]') continue

        try {
          const parsed = JSON.parse(data)
          const content = parsed.choices?.[0]?.delta?.content
          if (content) {
            onChunk(content)
          }

          if (parsed.usage) {
            usage = {
              inputTokens: parsed.usage.prompt_tokens || 0,
              outputTokens: parsed.usage.completion_tokens || 0,
              cost:
                (parsed.usage.prompt_tokens || 0) * INPUT_PRICE_PER_TOKEN +
                (parsed.usage.completion_tokens || 0) * OUTPUT_PRICE_PER_TOKEN,
            }
          }
        } catch {
          // 忽略解析错误
        }
      }
    }

    return usage
  }

  async generateText(
    prompt: string,
    systemPrompt: string
  ): Promise<{ text: string; usage: LLMUsage }> {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.getApiKey()}`,
      },
      body: JSON.stringify({
        model: 'qwen-turbo',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
        temperature: 0.3,
        max_tokens: 512,
      }),
    })

    if (!response.ok) {
      throw new Error(`Qwen API error: ${response.status}`)
    }

    const data = await response.json()
    const text = data.choices?.[0]?.message?.content || ''
    const usage: LLMUsage = {
      inputTokens: data.usage?.prompt_tokens || 0,
      outputTokens: data.usage?.completion_tokens || 0,
      cost:
        (data.usage?.prompt_tokens || 0) * INPUT_PRICE_PER_TOKEN +
        (data.usage?.completion_tokens || 0) * OUTPUT_PRICE_PER_TOKEN,
    }

    return { text, usage }
  }
}
