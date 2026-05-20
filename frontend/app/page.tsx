'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useEvalStore } from '@/store/evalStore'
import { fetchModels } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArrowRight, CheckCircle2, XCircle, Play, FileText, BarChart3 } from 'lucide-react'

export default function Dashboard() {
  const { setAvailableModels, session } = useEvalStore()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function init() {
      try {
        const models = await fetchModels()
        setAvailableModels(models)
        setError(null)
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [setAvailableModels])

  const isComplete = session.status === 'complete'

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight lg:text-4xl">
            Benchmark your local LLMs
          </h1>
          <p className="text-muted-foreground mt-2">
            Compare performance, speed, and quality across your Ollama models.
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border bg-muted/30 w-fit">
          <div className={`h-2 w-2 rounded-full ${error ? 'bg-destructive' : 'bg-green-500 animate-pulse'}`} />
          <span className="text-xs font-medium">
            {error ? 'Ollama disconnected' : 'Ollama connected'}
          </span>
        </div>
      </div>

      {error && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardContent className="pt-6 flex items-start gap-4">
            <XCircle className="h-5 w-5 text-destructive mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-destructive">Connection Error</p>
              <p className="text-sm text-muted-foreground">
                {error}. Make sure Ollama is running with <code className="bg-muted px-1 rounded">ollama serve</code>.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2 relative overflow-hidden group">
          <CardHeader>
            <CardTitle>New Evaluation</CardTitle>
            <CardDescription>Configure a new evaluation session with models and prompts.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <CheckCircle2 className="h-4 w-4 text-primary" /> Multi-model support
                </div>
                <div className="flex items-center gap-1">
                  <CheckCircle2 className="h-4 w-4 text-primary" /> LLM-as-Judge scoring
                </div>
                <div className="flex items-center gap-1">
                  <CheckCircle2 className="h-4 w-4 text-primary" /> Live metrics tracking
                </div>
              </div>
              <Link href="/evaluate" passHref>
                <Button size="lg" className="mt-4 group">
                  Start New Eval
                  <Play className="ml-2 h-4 w-4 fill-current transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
            </div>
          </CardContent>
          <div className="absolute -right-8 -bottom-8 text-primary/5 group-hover:text-primary/10 transition-colors">
            <Play size={160} />
          </div>
        </Card>

        <Card className="bg-muted/30 border-dashed">
          <CardHeader>
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Recent Session</CardTitle>
          </CardHeader>
          <CardContent>
            {isComplete ? (
              <div className="space-y-4">
                <div>
                  <p className="text-lg font-bold truncate">{session.config.evalName || 'Unnamed Session'}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {session.config.selectedModels.length} models • {session.config.prompts.length} prompts
                  </p>
                </div>
                <div className="flex flex-col gap-2">
                  <Link href="/results" passHref>
                    <Button variant="outline" size="sm" className="w-full justify-between">
                      View Results
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
                <FileText className="h-8 w-8 mb-2 opacity-20" />
                <p className="text-xs italic">No previous session data for this window.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {isComplete && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 animate-in fade-in slide-in-from-top-4 duration-700">
           {/* Quick summary stats could go here */}
        </div>
      )}
    </div>
  )
}
