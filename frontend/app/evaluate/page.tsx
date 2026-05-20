'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useEvalStore } from '@/store/evalStore'
import { fetchModels, streamEvaluation } from '@/lib/api'
import { ModelSelector } from '@/components/ModelSelector'
import { PromptInput } from '@/components/PromptInput'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ChevronRight, Play, Settings2, Info } from 'lucide-react'

export default function EvaluatePage() {
  const router = useRouter()
  const { availableModels, setAvailableModels, setConfig, startEval, appendToken, addResult, completeEval, setError, setProgress } = useEvalStore()
  
  const [evalName, setEvalName] = useState('')
  const [selectedModels, setSelectedModels] = useState<string[]>([])
  const [prompts, setPrompts] = useState<string[]>([])
  const [systemPrompt, setSystemPrompt] = useState('')
  const [judgeModel, setJudgeModel] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      if (availableModels.length === 0) {
        try {
          const models = await fetchModels()
          setAvailableModels(models)
        } catch (err) {
          console.error(err)
        }
      }
    }
    load()
  }, [availableModels.length, setAvailableModels])

  const handleRun = async () => {
    if (selectedModels.length === 0 || prompts.length === 0) return

    const config = {
      evalName: evalName || `Eval ${new Date().toLocaleTimeString()}`,
      selectedModels,
      prompts,
      systemPrompt,
      judgeModel: judgeModel === 'none' ? null : judgeModel
    }

    setConfig(config)
    startEval()
    router.push('/results')

    // Start evaluation in the background (Zustand will handle state)
    // Results page will pick up the 'running' status
    await streamEvaluation(
      config,
      (model, pIdx, token) => {
        appendToken(model, pIdx, token)
        setProgress({ currentModel: model, currentPromptIndex: pIdx })
      },
      (result) => {
        addResult(result)
      },
      () => {
        completeEval()
      },
      (err) => {
        setError(err)
      }
    )
  }

  const isValid = selectedModels.length > 0 && prompts.length > 0

  return (
    <div className="max-w-4xl mx-auto space-y-10 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Setup Evaluation</h1>
        <p className="text-muted-foreground">Define your benchmarks by selecting models and adding test prompts.</p>
      </div>

      {/* Section 1: Name */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary/10 text-primary text-[10px]">1</span>
          Session Details
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-2">
              <label className="text-sm font-medium">Evaluation Name</label>
              <Input 
                placeholder="e.g. Creative Writing Benchmark" 
                value={evalName}
                onChange={(e) => setEvalName(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Section 2: Models */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary/10 text-primary text-[10px]">2</span>
          Target Models
        </div>
        <Card>
          <CardContent className="pt-6">
            <ModelSelector 
              models={availableModels} 
              selected={selectedModels} 
              onChange={setSelectedModels} 
            />
          </CardContent>
        </Card>
      </section>

      {/* Section 3: Prompts */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary/10 text-primary text-[10px]">3</span>
          Test Prompts
        </div>
        <Card>
          <CardContent className="pt-6">
            <PromptInput 
              prompts={prompts} 
              onAdd={(p) => setPrompts([...prompts, p])} 
              onRemove={(idx) => setPrompts(prompts.filter((_, i) => i !== idx))}
            />
          </CardContent>
        </Card>
      </section>

      {/* Section 4: Advanced */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary/10 text-primary text-[10px]">4</span>
          Advanced Configuration
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <Settings2 className="w-4 h-4" />
              Optional Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium">System Prompt</label>
              <Textarea 
                placeholder="Set the persona or rules for the models..." 
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                className="resize-none h-24"
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">LLM-as-Judge Model</label>
              <Select onValueChange={setJudgeModel} defaultValue="none">
                <SelectTrigger>
                  <SelectValue placeholder="Select a model to score responses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None (No scoring)</SelectItem>
                  {availableModels.map((m) => (
                    <SelectItem key={m.name} value={m.name}>{m.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                <Info className="w-3 h-3" />
                Responses will be scored 0-10 based on accuracy, clarity, and relevance.
              </p>
            </div>
          </CardContent>
        </Card>
      </section>

      <div className="flex items-center justify-end gap-4 pt-4 border-t">
        <Button variant="ghost" onClick={() => router.push('/')}>Cancel</Button>
        <Button 
          size="lg" 
          disabled={!isValid} 
          onClick={handleRun}
          className="px-8 shadow-lg shadow-primary/20"
        >
          Run Evaluation
          <Play className="ml-2 h-4 w-4 fill-current" />
        </Button>
      </div>
    </div>
  )
}
