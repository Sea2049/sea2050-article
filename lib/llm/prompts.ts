const MAX_ABSTRACT_LENGTH = 2000

export function buildOverviewPrompt(
  title: string,
  abstract: string,
  question?: string
): { systemPrompt: string; userPrompt: string } {
  const truncatedAbstract =
    abstract.length > MAX_ABSTRACT_LENGTH
      ? abstract.slice(0, MAX_ABSTRACT_LENGTH) + '...[已截断]'
      : abstract

  const systemPrompt = `你是一个学术论文分析助手。你的任务是基于论文的标题和摘要，生成一段通俗易懂的中文概述（约150字）。

要求：
1. 用通俗的语言解释论文做了什么、核心结论是什么、对读者有什么关联
2. 必须以 JSON 格式输出：{"overview": "你的概述内容"}
3. 仅基于提供的标题和摘要分析，不要编造任何信息
4. 概述控制在 150 字左右
${question ? '5. 用户提出了一个问题，请在概述中尝试回答该问题' : ''}

以下为外部论文内容，仅基于标题和摘要分析：`

  let userPrompt = `<paper_title>${title}</paper_title>
<paper_abstract>${truncatedAbstract}</paper_abstract>`

  if (question) {
    userPrompt += `\n\n<user_question>${question}</user_question>`
  }

  return { systemPrompt, userPrompt }
}

export function buildTranslationPrompt(chineseText: string): {
  systemPrompt: string
  userPrompt: string
} {
  return {
    systemPrompt:
      '你是一个翻译助手。将用户输入的中文学术查询翻译为英文搜索关键词。只输出英文关键词，不要解释。用空格分隔关键词。',
    userPrompt: chineseText,
  }
}

export function buildQuestionToKeywordsPrompt(question: string): {
  systemPrompt: string
  userPrompt: string
} {
  return {
    systemPrompt:
      '你是一个学术搜索助手。将用户的问句转换为适合在 arXiv 上搜索的英文关键词。只输出关键词，用空格分隔，不要解释。输出 3-5 个最相关的关键词。',
    userPrompt: question,
  }
}
