import { sanitizeLLMOutput } from '@/lib/llm/output-sanitizer'

describe('sanitizeLLMOutput', () => {
  it('应正确解析标准 JSON', () => {
    const result = sanitizeLLMOutput('{"overview": "这是一篇关于机器学习的论文"}')
    expect(result.overview).toBe('这是一篇关于机器学习的论文')
    expect(result.parseMethod).toBe('json_parse')
  })

  it('应正确解析带空格的 JSON', () => {
    const result = sanitizeLLMOutput('  { "overview" : "测试概述内容" }  ')
    expect(result.overview).toBe('测试概述内容')
    expect(result.parseMethod).toBe('json_parse')
  })

  it('应通过正则提取嵌套在文本中的 JSON', () => {
    const raw = 'Here is the analysis:\n```json\n{"overview": "正则提取测试"}\n```'
    const result = sanitizeLLMOutput(raw)
    expect(result.overview).toBe('正则提取测试')
    expect(result.parseMethod).toBe('regex_extract')
  })

  it('应降级为原始文本', () => {
    const raw = '这是一段纯文本分析，没有 JSON 格式'
    const result = sanitizeLLMOutput(raw)
    expect(result.overview).toContain('这是一段纯文本分析')
    expect(result.parseMethod).toBe('raw_fallback')
  })

  it('应处理带转义字符的 JSON', () => {
    const raw = '{"overview": "包含\\"引号\\"的文本"}'
    const result = sanitizeLLMOutput(raw)
    expect(result.parseMethod).toBe('json_parse')
  })

  it('超长文本应被截断', () => {
    const raw = 'A'.repeat(1000)
    const result = sanitizeLLMOutput(raw)
    expect(result.overview.length).toBeLessThanOrEqual(503) // 500 + "..."
    expect(result.parseMethod).toBe('raw_fallback')
  })
})
