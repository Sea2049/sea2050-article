import { logger } from '@/lib/logger'

export interface SanitizedOutput {
  overview: string
  parseMethod: 'json_parse' | 'regex_extract' | 'raw_fallback'
}

export function sanitizeLLMOutput(raw: string): SanitizedOutput {
  // 策略 1: 直接 JSON.parse
  try {
    const parsed = JSON.parse(raw.trim())
    if (parsed.overview && typeof parsed.overview === 'string') {
      return { overview: parsed.overview, parseMethod: 'json_parse' }
    }
  } catch {
    // 继续尝试下一个策略
  }

  // 策略 2: 正则提取 JSON
  try {
    const jsonMatch = raw.match(/\{[\s\S]*?"overview"\s*:\s*"([\s\S]*?)"[\s\S]*?\}/)
    if (jsonMatch && jsonMatch[1]) {
      const overview = jsonMatch[1]
        .replace(/\\n/g, '\n')
        .replace(/\\"/g, '"')
        .replace(/\\\\/g, '\\')
      return { overview, parseMethod: 'regex_extract' }
    }
  } catch {
    // 继续尝试下一个策略
  }

  // 策略 3: 原始文本降级
  logger.warn({ raw: raw.slice(0, 200) }, 'LLM 输出 JSON 解析失败，使用原始文本降级')
  
  // 清理可能的 markdown 代码块标记
  let cleanText = raw
    .replace(/```json\s*/g, '')
    .replace(/```\s*/g, '')
    .replace(/^\s*\{.*\}\s*$/gm, '') // 移除不完整的 JSON 行
    .trim()

  // 如果清理后为空，使用原始文本
  if (!cleanText) {
    cleanText = raw.trim()
  }

  // 截取合理长度
  if (cleanText.length > 500) {
    cleanText = cleanText.slice(0, 500) + '...'
  }

  return { overview: cleanText, parseMethod: 'raw_fallback' }
}
