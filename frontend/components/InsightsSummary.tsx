'use client'

import { PromptResult } from '@/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Zap, ShieldCheck, TrendingUp, Award } from 'lucide-react'

interface InsightsSummaryProps {
  results: PromptResult[]
}

export function InsightsSummary({ results }: InsightsSummaryProps) {
  if (results.length === 0) return null

  const models = Array.from(new Set(results.map((r) => r.model)))
  
  const stats = models.map((model) => {
    const modelResults = results.filter((r) => r.model === model)
    const avgLatency = modelResults.reduce((acc, r) => acc + r.latencyMs, 0) / modelResults.length
    const avgScore = modelResults.reduce((acc, r) => acc + (r.score || 0), 0) / modelResults.length
    const avgTps = modelResults.reduce((acc, r) => acc + r.tokensPerSecond, 0) / modelResults.length
    
    return { model, avgLatency, avgScore, avgTps }
  })

  const fastest = [...stats].sort((a, b) => a.avgLatency - b.avgLatency)[0]
  const highestQuality = [...stats].sort((a, b) => b.avgScore - a.avgScore)[0]
  const highestThroughput = [...stats].sort((a, b) => b.avgTps - a.avgTps)[0]
  
  // Efficiency: score per second (latency in seconds)
  const mostEfficient = [...stats].sort((a, b) => {
    const effA = a.avgScore / (a.avgLatency / 1000)
    const effB = b.avgScore / (b.avgLatency / 1000)
    return effB - effA
  })[0]

  const insights = [
    {
      title: 'Fastest Response',
      value: fastest.model,
      description: `Lowest average latency at ${(fastest.avgLatency / 1000).toFixed(2)}s.`,
      icon: Zap,
      color: 'text-yellow-500'
    },
    {
      title: 'Highest Quality',
      value: highestQuality.model,
      description: `Best overall performance with an average score of ${highestQuality.avgScore.toFixed(1)}/10.`,
      icon: ShieldCheck,
      color: 'text-green-500'
    },
    {
      title: 'Best Throughput',
      value: highestThroughput.model,
      description: `Highest generation speed at ${highestThroughput.avgTps.toFixed(1)} tokens/sec.`,
      icon: TrendingUp,
      color: 'text-blue-500'
    },
    {
      title: 'Efficiency Winner',
      value: mostEfficient.model,
      description: 'Best balance of quality and speed (highest score per second).',
      icon: Award,
      color: 'text-purple-500'
    }
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {insights.map((insight, idx) => (
        <Card key={idx} className="border-none bg-muted/20">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {insight.title}
            </CardTitle>
            <insight.icon className={`h-4 w-4 ${insight.color}`} />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold truncate">{insight.value}</div>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              {insight.description}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
