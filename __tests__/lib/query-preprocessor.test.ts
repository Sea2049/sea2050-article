// 测试查询预处理的辅助函数（不依赖 LLM 调用）

describe('查询预处理辅助函数', () => {
  // 问句检测
  function isQuestion(input: string): boolean {
    if (/[?？]/.test(input)) return true
    if (/^(什么|怎么|如何|为什么|哪些|哪个|有没有|是否|能不能|可以|请问)/.test(input)) return true
    if (/^(what|how|why|where|which|who|when|is|are|can|do|does|could|would|should)\s/i.test(input))
      return true
    return false
  }

  function containsChinese(text: string): boolean {
    return /[\u4e00-\u9fff]/.test(text)
  }

  describe('问句检测', () => {
    it('应检测英文问号', () => {
      expect(isQuestion('what is deep learning?')).toBe(true)
    })

    it('应检测中文问号', () => {
      expect(isQuestion('深度学习是什么？')).toBe(true)
    })

    it('应检测英文问句开头', () => {
      expect(isQuestion('How does reinforcement learning work')).toBe(true)
      expect(isQuestion('What are the latest advances')).toBe(true)
    })

    it('应检测中文问句模式', () => {
      expect(isQuestion('如何使用强化学习')).toBe(true)
      expect(isQuestion('什么是量化金融')).toBe(true)
      expect(isQuestion('哪些方法最有效')).toBe(true)
    })

    it('纯关键词不应被检测为问句', () => {
      expect(isQuestion('deep reinforcement learning robotics')).toBe(false)
      expect(isQuestion('transformer attention mechanism')).toBe(false)
    })
  })

  describe('中文检测', () => {
    it('应检测到中文字符', () => {
      expect(containsChinese('机器人强化学习')).toBe(true)
      expect(containsChinese('mixed 中英文')).toBe(true)
    })

    it('纯英文不应被检测为中文', () => {
      expect(containsChinese('deep learning robotics')).toBe(false)
    })
  })
})
