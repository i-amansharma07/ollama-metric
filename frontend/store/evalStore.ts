import { create } from 'zustand'
import { OllamaModel, PromptResult, EvalConfig, EvalSession } from '../types'

interface EvalStore {
  availableModels: OllamaModel[]
  session: EvalSession
  setAvailableModels: (models: OllamaModel[]) => void
  setConfig: (config: EvalConfig) => void
  startEval: () => void
  appendToken: (model: string, promptIndex: number, token: string) => void
  addResult: (result: PromptResult) => void
  setProgress: (progress: Partial<EvalSession['progress']>) => void
  completeEval: () => void
  setError: (error: string) => void
  resetSession: () => void
}

const initialConfig: EvalConfig = {
  selectedModels: [],
  prompts: [],
  systemPrompt: '',
  judgeModel: null,
  evalName: ''
}

const initialSession: EvalSession = {
  config: initialConfig,
  results: [],
  status: 'idle',
  progress: {
    currentModel: '',
    currentPromptIndex: 0,
    totalCombinations: 0,
    completedCombinations: 0
  },
  liveTokens: {}
}

export const useEvalStore = create<EvalStore>((set) => ({
  availableModels: [],
  session: initialSession,

  setAvailableModels: (models) => set({ availableModels: models }),

  setConfig: (config) => set((state) => ({
    session: {
      ...state.session,
      config,
      progress: {
        ...state.session.progress,
        totalCombinations: config.selectedModels.length * config.prompts.length
      }
    }
  })),

  startEval: () => set((state) => ({
    session: {
      ...state.session,
      status: 'running',
      results: [],
      liveTokens: {},
      error: undefined,
      progress: {
        ...state.session.progress,
        completedCombinations: 0,
        currentPromptIndex: 0,
        currentModel: state.session.config.selectedModels[0] || ''
      }
    }
  })),

  appendToken: (model, promptIndex, token) => set((state) => {
    const key = `${model}-${promptIndex}`
    const currentTokens = state.session.liveTokens[key] || ''
    return {
      session: {
        ...state.session,
        liveTokens: {
          ...state.session.liveTokens,
          [key]: currentTokens + token
        }
      }
    }
  }),

  addResult: (result) => set((state) => {
    const existingIndex = state.session.results.findIndex(
      (r) => r.model === result.model && r.promptIndex === result.promptIndex
    )
    
    let newResults = [...state.session.results]
    let completedAdjustment = 0
    
    if (existingIndex >= 0) {
      newResults[existingIndex] = result
    } else {
      newResults.push(result)
      completedAdjustment = 1
    }

    return {
      session: {
        ...state.session,
        results: newResults,
        progress: {
          ...state.session.progress,
          completedCombinations: state.session.progress.completedCombinations + completedAdjustment
        }
      }
    }
  }),

  setProgress: (progress) => set((state) => ({
    session: {
      ...state.session,
      progress: { ...state.session.progress, ...progress }
    }
  })),

  completeEval: () => set((state) => ({
    session: { ...state.session, status: 'complete' }
  })),

  setError: (error) => set((state) => ({
    session: { ...state.session, status: 'error', error }
  })),

  resetSession: () => set({ session: initialSession })
}))
