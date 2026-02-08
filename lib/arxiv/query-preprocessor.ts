import { generateWithFallback } from '@/lib/llm/provider'
import { buildTranslationPrompt, buildQuestionToKeywordsPrompt } from '@/lib/llm/prompts'
import { logger } from '@/lib/logger'

export interface PreprocessedQuery {
  isQuestion: boolean
  arxivQuery: string
  originalInput: string
  processedKeywords: string
}

// 检测是否为问句
function isQuestion(input: string): boolean {
  // 英文问号或中文问号
  if (/[?？]/.test(input)) return true
  // 中文问句常见模式
  if (/^(什么|怎么|如何|为什么|哪些|哪个|有没有|是否|能不能|可以|请问)/.test(input)) return true
  // 英文问句模式
  if (/^(what|how|why|where|which|who|when|is|are|can|do|does|could|would|should)\s/i.test(input))
    return true
  return false
}

// 检测是否为中文
function containsChinese(text: string): boolean {
  return /[\u4e00-\u9fff]/.test(text)
}

export async function preprocessQuery(userInput: string): Promise<PreprocessedQuery> {
  const input = userInput.trim()
  const questionDetected = isQuestion(input)

  // 纯英文关键词（非问句、非中文）→ 直接透传
  if (!questionDetected && !containsChinese(input)) {
    const keywords = input
    return {
      isQuestion: false,
      arxivQuery: `all:${keywords.replace(/\s+/g, '+AND+all:')}`,
      originalInput: input,
      processedKeywords: keywords,
    }
  }

  try {
    let englishKeywords: string

    if (containsChinese(input)) {
      if (questionDetected) {
        // 中文问句 → LLM 提取关键词
        const { systemPrompt, userPrompt } = buildQuestionToKeywordsPrompt(input)
        const result = await generateWithFallback(userPrompt, systemPrompt)
        englishKeywords = result.text.trim()
      } else {
        // 中文关键词 → LLM 翻译为英文
        const { systemPrompt, userPrompt } = buildTranslationPrompt(input)
        const result = await generateWithFallback(userPrompt, systemPrompt)
        englishKeywords = result.text.trim()
      }
    } else {
      // 英文问句 → LLM 提取关键词
      const { systemPrompt, userPrompt } = buildQuestionToKeywordsPrompt(input)
      const result = await generateWithFallback(userPrompt, systemPrompt)
      englishKeywords = result.text.trim()
    }

    // 清理 LLM 输出（移除可能的引号、多余符号）
    englishKeywords = englishKeywords
      .replace(/["""'']/g, '')
      .replace(/\n/g, ' ')
      .trim()

    const arxivQuery = `all:${englishKeywords.replace(/\s+/g, '+AND+all:')}`

    logger.info({ input, englishKeywords, questionDetected }, '查询预处理完成')

    return {
      isQuestion: questionDetected,
      arxivQuery,
      originalInput: input,
      processedKeywords: englishKeywords,
    }
  } catch (error) {
    logger.error({ error, input }, '查询预处理 LLM 调用失败，使用原始输入')
    // LLM 失败时降级：直接使用原始输入
    return {
      isQuestion: questionDetected,
      arxivQuery: `all:${input.replace(/\s+/g, '+')}`,
      originalInput: input,
      processedKeywords: input,
    }
  }
}
