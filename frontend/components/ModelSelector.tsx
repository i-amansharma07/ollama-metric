'use client'

import { OllamaModel } from '@/types'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'

interface ModelSelectorProps {
  models: OllamaModel[]
  selected: string[]
  onChange: (selected: string[]) => void
}

export function ModelSelector({ models, selected, onChange }: ModelSelectorProps) {
  const toggleModel = (modelName: string) => {
    if (selected.includes(modelName)) {
      onChange(selected.filter((m) => m !== modelName))
    } else {
      onChange([...selected, modelName])
    }
  }

  const selectAll = () => onChange(models.map((m) => m.name))
  const deselectAll = () => onChange([])

  if (models.length === 0) {
    return (
      <div className="p-4 border rounded-lg bg-muted/50 text-center">
        <p className="text-sm text-muted-foreground">
          No models found. Pull a model with: <code className="bg-muted px-1 rounded">ollama pull mistral</code>
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">Select Models</h3>
        <div className="flex gap-2">
          <button 
            onClick={selectAll}
            className="text-xs text-primary hover:underline"
          >
            Select All
          </button>
          <span className="text-muted-foreground text-xs">•</span>
          <button 
            onClick={deselectAll}
            className="text-xs text-primary hover:underline"
          >
            Deselect All
          </button>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {models.map((model) => (
          <div
            key={model.name}
            className={`flex items-center space-x-3 p-3 rounded-lg border transition-colors cursor-pointer hover:bg-muted/50 ${
              selected.includes(model.name) ? 'border-primary bg-primary/5' : 'border-input'
            }`}
            onClick={() => toggleModel(model.name)}
          >
            <Checkbox
              id={`model-${model.name}`}
              checked={selected.includes(model.name)}
              onCheckedChange={() => toggleModel(model.name)}
              onClick={(e) => e.stopPropagation()}
            />
            <div className="flex-1 min-w-0">
              <label
                htmlFor={`model-${model.name}`}
                className="text-sm font-medium leading-none cursor-pointer block truncate"
              >
                {model.name}
              </label>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
