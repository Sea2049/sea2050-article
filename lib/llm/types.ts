export interface LLMUsage {
  inputTokens: number
  outputTokens: number
  cost: number // ¥
}

export interface LLMProvider {
  name: string
  streamAnalysis(
    prompt: string,
    systemPrompt: string,
    onChunk: (chunk: string) => void
  ): Promise<LLMUsage>
  generateText(prompt: string, systemPrompt: string): Promise<{ text: string; usage: LLMUsage }>
}

export interface LLMStreamMessage {
  paper_id: string
  chunk: string
  done: boolean
  budget_exceeded?: boolean
}
