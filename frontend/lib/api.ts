import { EvalConfig, OllamaModel, PromptResult } from '../types'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export async function fetchModels(): Promise<OllamaModel[]> {
  try {
    const res = await fetch(`${BASE_URL}/models`)
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.detail || 'Failed to fetch models')
    }
    const data = await res.json()
    return data.models.map((name: string) => ({
      name,
      size: 0, // Ollama API/tags doesn't always provide size in a simple way here, but we can placeholder it
      modified_at: new Date().toISOString()
    }))
  } catch (error) {
    console.error('Error fetching models:', error)
    throw error
  }
}

export async function streamEvaluation(
  config: EvalConfig,
  onToken: (model: string, promptIndex: number, token: string) => void,
  onResult: (result: PromptResult) => void,
  onDone: () => void,
  onError: (err: string) => void
): Promise<void> {
  try {
    const payload = {
      models: config.selectedModels,
      prompts: config.prompts,
      system_prompt: config.systemPrompt || undefined,
      judge_model: config.judgeModel || undefined,
    }

    const response = await fetch(`${BASE_URL}/evaluate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || 'Evaluation failed')
    }

    const reader = response.body?.getReader()
    if (!reader) throw new Error('No reader available')

    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      
      // Keep the last partial line in the buffer
      buffer = lines.pop() || ''

      let currentEvent = ''

      for (const line of lines) {
        if (line.startsWith('event:')) {
          currentEvent = line.replace('event:', '').trim()
        } else if (line.startsWith('data:')) {
          const dataStr = line.replace('data:', '').trim()
          try {
            const data = JSON.parse(dataStr)
            
            if (currentEvent === 'token') {
              onToken(data.model, data.prompt_index, data.token)
            } else if (currentEvent === 'result') {
              onResult({
                model: data.model,
                promptIndex: data.prompt_index,
                prompt: config.prompts[data.prompt_index],
                response: data.response,
                latencyMs: data.latency_ms,
                tokensPerSecond: data.tokens_per_second,
                totalTokens: data.total_tokens,
                ttftMs: data.ttft_ms,
                score: data.score
              })
            } else if (currentEvent === 'done') {
              onDone()
            } else if (currentEvent === 'error') {
              onError(data.message)
            }
          } catch (e) {
            console.error('Error parsing SSE data:', e, dataStr)
          }
        }
      }
    }
  } catch (error: any) {
    onError(error.message || 'An unexpected error occurred')
  }
}
