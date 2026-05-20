'use client'

import { PromptResult } from '@/types'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface ResultsTableProps {
  results: PromptResult[]
  models: string[]
  prompts: string[]
}

export function ResultsTable({ results, models, prompts }: ResultsTableProps) {
  // Group results by prompt index
  const resultsByPrompt = prompts.map((prompt, pIdx) => {
    const promptResults = results.filter((r) => r.promptIndex === pIdx)
    return { prompt, pIdx, results: promptResults }
  })

  return (
    <div className="space-y-8">
      {resultsByPrompt.map(({ prompt, pIdx, results: pResults }) => (
        <div key={pIdx} className="space-y-4">
          <div className="flex items-start gap-4 p-4 rounded-lg bg-muted/30 border border-dashed">
            <Badge variant="secondary" className="font-mono mt-0.5">Prompt {pIdx + 1}</Badge>
            <p className="text-sm font-medium leading-relaxed">{prompt}</p>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {models.map((model) => {
              const result = pResults.find((r) => r.model === model)
              
              return (
                <Card key={model} className={`flex flex-col ${result?.score && result.score >= 8 ? 'border-green-500/50 bg-green-500/5' : ''}`}>
                  <CardHeader className="pb-3 border-b bg-muted/10">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-bold truncate pr-2">{model}</CardTitle>
                      {result?.score !== null && result?.score !== undefined && (
                        <Badge variant={result.score >= 7 ? 'default' : 'secondary'} className={result.score >= 7 ? 'bg-green-600 hover:bg-green-600' : ''}>
                          Score: {result.score.toFixed(1)}
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="pt-4 flex-1 flex flex-col">
                    {result ? (
                      <>
                        <div className="flex-1 text-sm leading-relaxed whitespace-pre-wrap mb-4 font-serif italic text-muted-foreground">
                          "{result.response}"
                        </div>
                        <div className="grid grid-cols-2 gap-2 mt-auto pt-4 border-t border-dashed">
                          <div className="flex flex-col">
                            <span className="text-[10px] uppercase text-muted-foreground font-semibold">Latency</span>
                            <span className="text-xs font-mono">{(result.latencyMs / 1000).toFixed(2)}s</span>
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[10px] uppercase text-muted-foreground font-semibold">Speed</span>
                            <span className="text-xs font-mono">{result.tokensPerSecond.toFixed(1)} t/s</span>
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[10px] uppercase text-muted-foreground font-semibold">Tokens</span>
                            <span className="text-xs font-mono">{result.totalTokens}</span>
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[10px] uppercase text-muted-foreground font-semibold">TTFT</span>
                            <span className="text-xs font-mono">{result.ttftMs.toFixed(0)}ms</span>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center justify-center h-24 text-muted-foreground text-xs italic">
                        No result for this model
                      </div>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
