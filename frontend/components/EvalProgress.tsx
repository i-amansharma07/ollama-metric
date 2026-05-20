'use client'

import { useEffect, useRef } from 'react'
import { Progress } from '@/components/ui/progress'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Loader2 } from 'lucide-react'

interface EvalProgressProps {
  progress: {
    currentModel: string
    currentPromptIndex: number
    totalCombinations: number
    completedCombinations: number
  }
  liveTokens: string
  totalPrompts: number
}

export function EvalProgress({ progress, liveTokens, totalPrompts }: EvalProgressProps) {
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [liveTokens])

  const percent = Math.round(
    (progress.completedCombinations / progress.totalCombinations) * 100
  )

  return (
    <Card className="border-none shadow-none bg-muted/30">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between mb-2">
          <CardTitle className="text-lg font-semibold">Running Evaluation</CardTitle>
          <Badge variant="outline" className="font-mono">
            {progress.completedCombinations} / {progress.totalCombinations}
          </Badge>
        </div>
        <Progress value={percent} className="h-2" />
        <p className="text-xs text-muted-foreground mt-2">
          Testing <span className="font-semibold text-foreground">{progress.currentModel}</span> on prompt {progress.currentPromptIndex + 1} of {totalPrompts}
        </p>
      </CardHeader>
      <CardContent>
        <div className="relative mt-4">
          <div 
            ref={scrollRef}
            className="h-[300px] overflow-y-auto rounded-lg border bg-background p-4 font-mono text-sm leading-relaxed scroll-smooth"
          >
            {liveTokens ? (
              <p className="whitespace-pre-wrap">{liveTokens}</p>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                <Loader2 className="h-6 w-6 animate-spin mb-2" />
                <p>Waiting for first token...</p>
              </div>
            )}
          </div>
          <div className="absolute top-2 right-2">
             <Badge variant="secondary" className="animate-pulse bg-primary/10 text-primary border-primary/20">
               Live
             </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
