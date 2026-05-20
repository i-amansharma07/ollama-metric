export interface OllamaModel {
  name: string
  size: number
  modified_at: string
}

export interface PromptResult {
  model: string
  promptIndex: number
  prompt: string
  response: string
  latencyMs: number
  tokensPerSecond: number
  totalTokens: number
  ttftMs: number
  score: number | null
}

export interface EvalConfig {
  selectedModels: string[]
  prompts: string[]
  systemPrompt: string
  judgeModel: string | null
  evalName: string
}

export interface EvalSession {
  config: EvalConfig
  results: PromptResult[]
  status: 'idle' | 'running' | 'complete' | 'error'
  progress: {
    currentModel: string
    currentPromptIndex: number
    totalCombinations: number
    completedCombinations: number
  }
  liveTokens: Record<string, string>   // key: `${model}-${promptIndex}`
  error?: string
}
