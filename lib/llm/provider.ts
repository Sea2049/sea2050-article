import { LLMProvider, LLMUsage } from './types'
import { DeepSeekProvider } from './deepseek'
import { QwenProvider } from './qwen'
import { logger } from '@/lib/logger'

const MAX_RETRIES = 2

let primaryProvider: LLMProvider | null = null
let fallbackProvider: LLMProvider | null = null

function getPrimaryProvider(): LLMProvider {
  if (!primaryProvider) {
    primaryProvider = new DeepSeekProvider()
  }
  return primaryProvider
}

function getFallbackProvider(): LLMProvider {
  if (!fallbackProvider) {
    fallbackProvider = new QwenProvider()
  }
  return fallbackProvider
}

export async function streamWithFallback(
  prompt: string,
  systemPrompt: string,
  onChunk: (chunk: string) => void
): Promise<LLMUsage> {
  const providers = [getPrimaryProvider(), getFallbackProvider()]

  for (const provider of providers) {
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        logger.info({ provider: provider.name, attempt }, '开始 LLM streaming 分析')
        const usage = await provider.streamAnalysis(prompt, systemPrompt, onChunk)
        return usage
      } catch (error) {
        logger.warn(
          { provider: provider.name, attempt, error },
          'LLM 调用失败，尝试重试'
        )
        if (attempt === MAX_RETRIES) {
          logger.error({ provider: provider.name }, '重试耗尽，切换到备选 Provider')
          break
        }
      }
    }
  }

  throw new Error('所有 LLM Provider 均不可用')
}

export async function generateWithFallback(
  prompt: string,
  systemPrompt: string
): Promise<{ text: string; usage: LLMUsage }> {
  const providers = [getPrimaryProvider(), getFallbackProvider()]

  for (const provider of providers) {
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        return await provider.generateText(prompt, systemPrompt)
      } catch (error) {
        logger.warn({ provider: provider.name, attempt, error }, 'LLM 文本生成失败')
        if (attempt === MAX_RETRIES) break
      }
    }
  }

  throw new Error('所有 LLM Provider 均不可用')
}

export function getLLMProvider(): LLMProvider {
  return getPrimaryProvider()
}
