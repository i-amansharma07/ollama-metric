'use client'

import { useState } from 'react'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { X, Plus, ClipboardList } from 'lucide-react'

interface PromptInputProps {
  prompts: string[]
  onAdd: (prompt: string) => void
  onRemove: (index: number) => void
}

export function PromptInput({ prompts, onAdd, onRemove }: PromptInputProps) {
  const [currentPrompt, setCurrentPrompt] = useState('')
  const [batchMode, setBatchMode] = useState(false)

  const handleAdd = () => {
    if (!currentPrompt.trim()) return
    
    if (batchMode) {
      const splitPrompts = currentPrompt
        .split('\n')
        .map((p) => p.trim())
        .filter((p) => p.length > 0)
      splitPrompts.forEach((p) => onAdd(p))
    } else {
      onAdd(currentPrompt.trim())
    }
    setCurrentPrompt('')
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">Add Prompts</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setBatchMode(!batchMode)}
          className="text-xs h-8"
        >
          <ClipboardList className="w-3 h-3 mr-1" />
          {batchMode ? 'Switch to Single' : 'Batch Paste Mode'}
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        <Textarea
          placeholder={batchMode ? "Paste multiple prompts, one per line..." : "Enter a test prompt..."}
          value={currentPrompt}
          onChange={(e) => setCurrentPrompt(e.target.value)}
          className="min-h-[100px] resize-none"
        />
        <Button 
          onClick={handleAdd} 
          disabled={!currentPrompt.trim()}
          className="w-full sm:w-auto self-end"
        >
          <Plus className="w-4 h-4 mr-2" />
          {batchMode ? 'Add All Prompts' : 'Add Prompt'}
        </Button>
      </div>

      {prompts.length > 0 && (
        <div className="space-y-2 mt-4">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Prompts to evaluate ({prompts.length})
          </p>
          <div className="space-y-2">
            {prompts.map((prompt, index) => (
              <div 
                key={index} 
                className="flex items-start gap-3 p-3 rounded-lg border bg-muted/30 group"
              >
                <span className="text-xs font-mono text-muted-foreground mt-0.5 w-4">
                  {index + 1}
                </span>
                <p className="text-sm flex-1 leading-relaxed">{prompt}</p>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onRemove(index)}
                  className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
