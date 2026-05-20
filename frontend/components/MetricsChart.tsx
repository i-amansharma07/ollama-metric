'use client'

import { PromptResult } from '@/types'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  ZAxis,
  LabelList
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface MetricsChartProps {
  results: PromptResult[]
}

export function MetricsChart({ results }: MetricsChartProps) {
  // Filter for valid results (must have non-zero latency and tokens)
  const validResults = results.filter(r => r.latencyMs > 0 && r.totalTokens > 0)
  
  // Compute averages per model
  const models = Array.from(new Set(validResults.map((r) => r.model)))
  
  const modelStats = models.map((model) => {
    const modelResults = validResults.filter((r) => r.model === model)
    if (modelResults.length === 0) return null

    const avgLatency = modelResults.reduce((acc, r) => acc + r.latencyMs, 0) / modelResults.length
    
    const resultsWithScore = modelResults.filter(r => r.score !== null)
    const avgScore = resultsWithScore.length > 0
      ? resultsWithScore.reduce((acc, r) => acc + (r.score || 0), 0) / resultsWithScore.length
      : 0

    const avgTps = modelResults.reduce((acc, r) => acc + r.tokensPerSecond, 0) / modelResults.length

    return {
      model,
      latency: Number((avgLatency / 1000).toFixed(2)), // in seconds
      score: Number(avgScore.toFixed(1)),
      tps: Number(avgTps.toFixed(1)),
      count: modelResults.length
    }
  }).filter((s): s is NonNullable<typeof s> => s !== null)

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Average Latency (seconds)</CardTitle>
          <p className="text-xs text-muted-foreground">Lower is faster</p>
        </CardHeader>
        <CardContent className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={modelStats} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis 
                dataKey="model" 
                fontSize={10} 
                tick={{ fill: 'hsl(var(--muted-foreground))' }} 
                axisLine={false}
                tickLine={false}
                minTickGap={10}
              />
              <YAxis 
                fontSize={10} 
                tick={{ fill: 'hsl(var(--muted-foreground))' }} 
                axisLine={false}
                tickLine={false}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--background))', 
                  borderColor: 'hsl(var(--border))', 
                  fontSize: '12px',
                  borderRadius: '8px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                }}
                cursor={{ fill: 'hsl(var(--muted)/0.2)' }}
                isAnimationActive={false}
              />
              <Bar 
                dataKey="latency" 
                fill="hsl(var(--primary))" 
                radius={[4, 4, 0, 0]} 
                isAnimationActive={false}
                barSize={40}
                activeBar={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Latency vs Quality</CardTitle>
          <p className="text-xs text-muted-foreground">Top-left is ideal (Fast & High Score)</p>
        </CardHeader>
        <CardContent className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis 
                type="number" 
                dataKey="latency" 
                name="Latency" 
                unit="s" 
                fontSize={10}
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
                label={{ value: 'Latency (s)', position: 'insideBottom', offset: -10, fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis 
                type="number" 
                dataKey="score" 
                name="Score" 
                domain={[0, 10]} 
                fontSize={10}
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
                label={{ value: 'Score', angle: -90, position: 'insideLeft', fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                axisLine={false}
                tickLine={false}
              />
              <ZAxis type="category" dataKey="model" name="Model" />
              <Tooltip 
                cursor={{ strokeDasharray: '3 3' }}
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--background))', 
                  borderColor: 'hsl(var(--border))', 
                  fontSize: '12px',
                  borderRadius: '8px'
                }}
                isAnimationActive={false}
              />
              <Scatter 
                name="Models" 
                data={modelStats} 
                fill="hsl(var(--primary))"
                isAnimationActive={false}
              >
                <LabelList dataKey="model" position="top" style={{ fontSize: '10px', fill: 'hsl(var(--foreground))' }} />
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle className="text-sm font-medium">Tokens per Second</CardTitle>
          <p className="text-xs text-muted-foreground">Throughput performance</p>
        </CardHeader>
        <CardContent className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={modelStats} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
              <XAxis type="number" fontSize={10} tick={{ fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <YAxis 
                dataKey="model" 
                type="category" 
                width={100} 
                fontSize={10} 
                tick={{ fill: 'hsl(var(--muted-foreground))' }} 
                axisLine={false} 
                tickLine={false}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--background))', 
                  borderColor: 'hsl(var(--border))', 
                  fontSize: '12px',
                  borderRadius: '8px'
                }}
                isAnimationActive={false}
                cursor={{ fill: 'hsl(var(--muted)/0.2)' }}
              />
              <Bar 
                dataKey="tps" 
                fill="hsl(var(--primary)/0.7)" 
                radius={[0, 4, 4, 0]} 
                isAnimationActive={false}
                barSize={30}
                activeBar={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}
