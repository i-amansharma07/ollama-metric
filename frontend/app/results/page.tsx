'use client'

import { useEvalStore } from '@/store/evalStore'
import { EvalProgress } from '@/components/EvalProgress'
import { ResultsTable } from '@/components/ResultsTable'
import { MetricsChart } from '@/components/MetricsChart'
import { InsightsSummary } from '@/components/InsightsSummary'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { AlertCircle, ArrowLeft, RefreshCw, LayoutGrid, BarChart3, Lightbulb } from 'lucide-react'
import Link from 'next/link'

export default function ResultsPage() {
  const { session } = useEvalStore()
  const { status, results, config, progress, liveTokens, error } = session

  const currentKey = `${progress.currentModel}-${progress.currentPromptIndex}`
  const currentLiveTokens = liveTokens[currentKey] || ''

  if (status === 'idle') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4">
        <div className="p-4 rounded-full bg-muted">
          <AlertCircle className="w-8 h-8 text-muted-foreground" />
        </div>
        <div>
          <h2 className="text-xl font-bold">No Active Session</h2>
          <p className="text-muted-foreground">Please start a new evaluation to see results.</p>
        </div>
        <Link href="/evaluate" passHref>
          <Button>Go to Setup</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Link href="/evaluate" className="text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <h1 className="text-2xl font-bold tracking-tight">{config.evalName}</h1>
            <Badge variant={status === 'running' ? 'secondary' : status === 'complete' ? 'default' : 'destructive'}>
              {status.toUpperCase()}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {config.selectedModels.length} models • {config.prompts.length} prompts
          </p>
        </div>
        {status === 'complete' && (
          <div className="flex items-center gap-2">
            <Link href="/evaluate" passHref>
              <Button variant="outline" size="sm">
                <RefreshCw className="w-4 h-4 mr-2" />
                New Eval
              </Button>
            </Link>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/50 flex items-center gap-3 text-destructive">
          <AlertCircle className="w-5 h-5" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      {status === 'running' && (
        <EvalProgress 
          progress={progress} 
          liveTokens={currentLiveTokens} 
          totalPrompts={config.prompts.length}
        />
      )}

      {(status === 'complete' || results.length > 0) && (
        <Tabs defaultValue="comparison" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-3 mb-8">
            <TabsTrigger value="comparison" className="flex items-center gap-2">
              <LayoutGrid className="w-4 h-4" />
              Side-by-Side
            </TabsTrigger>
            <TabsTrigger value="metrics" className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Metrics
            </TabsTrigger>
            <TabsTrigger value="insights" className="flex items-center gap-2">
              <Lightbulb className="w-4 h-4" />
              Insights
            </TabsTrigger>
          </TabsList>

          <TabsContent value="comparison" className="space-y-4 outline-none">
            <ResultsTable 
              results={results} 
              models={config.selectedModels} 
              prompts={config.prompts} 
            />
          </TabsContent>

          <TabsContent value="metrics" className="outline-none">
            <MetricsChart results={results} />
          </TabsContent>

          <TabsContent value="insights" className="outline-none">
            <InsightsSummary results={results} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}
