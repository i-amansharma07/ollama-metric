# LLM Evaluation MVP — Gemini CLI Project Spec

You are building an **LLM Evaluation Tool** — a full-stack web app that lets users
select locally running Ollama models, run test prompts against them, and compare
results side by side with performance metrics. There is  **no database** . All state
lives in React (frontend) for the duration of the session.

---

## Project Structure

Scaffold the project with this exact folder structure:

```
llm-eval/
├── frontend/                  # Next.js 14 App Router
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx           # Dashboard / home
│   │   ├── evaluate/
│   │   │   └── page.tsx       # New evaluation setup page
│   │   └── results/
│   │       └── page.tsx       # Results + insights page
│   ├── components/
│   │   ├── ModelSelector.tsx
│   │   ├── PromptInput.tsx
│   │   ├── EvalProgress.tsx
│   │   ├── ResultsTable.tsx
│   │   ├── MetricsChart.tsx
│   │   └── InsightsSummary.tsx
│   ├── store/
│   │   └── evalStore.ts       # Zustand store for all session state
│   ├── types/
│   │   └── index.ts           # Shared TypeScript types
│   └── lib/
│       └── api.ts             # API call helpers (fetch wrappers)
│
├── backend/                   # FastAPI (Python)
│   ├── main.py
│   ├── routes/
│   │   ├── models.py          # GET /models — list Ollama models
│   │   └── evaluate.py        # POST /evaluate — stream eval results
│   ├── services/
│   │   └── ollama.py          # Ollama API interaction logic
│   └── schemas/
│       └── eval.py            # Pydantic request/response schemas
│
└── README.md
```

---

## Tech Stack

### Frontend

* **Next.js 14** with App Router and TypeScript
* **Tailwind CSS** for styling
* **Zustand** for global session state (no Redux, no Context API)
* **Recharts** for metrics visualization (latency bar chart, quality scatter plot)
* **shadcn/ui** for base UI components (buttons, inputs, dropdowns, progress)

Install frontend deps:

```bash
cd frontend
npx create-next-app@latest . --typescript --tailwind --app --src-dir=false
npm install zustand recharts
npx shadcn@latest init
npx shadcn@latest add button input textarea select progress badge card tabs
```

### Backend

* **Python 3.11+** with `uv` as the package manager
* **FastAPI** for the API server
* **httpx** for async HTTP calls to Ollama
* **uvicorn** as the ASGI server

Bootstrap backend:

```bash
cd backend
uv init
uv add fastapi uvicorn httpx python-dotenv
```

Run backend:

```bash
uv run uvicorn main:app --reload --port 8000
```

---

## Environment Variables

### frontend/.env.local

```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### backend/.env

```
OLLAMA_BASE_URL=http://localhost:11434
```

---

## Backend Implementation

### `backend/main.py`

* Create FastAPI app with CORS middleware allowing `http://localhost:3000`
* Mount routes from `routes/models.py` and `routes/evaluate.py`
* Add a root health check: `GET /` returns `{ "status": "ok" }`

### `backend/services/ollama.py`

Create an `OllamaService` class with these async methods:

**`get_models()`**

* Call `GET {OLLAMA_BASE_URL}/api/tags`
* Return list of model names (extract `name` from each item in `models` array)

**`stream_generate(model: str, prompt: str, system_prompt: str | None)`**

* Call `POST {OLLAMA_BASE_URL}/api/generate` with `stream=True`
* Payload: `{ model, prompt, system, stream: true }`
* Use `httpx.AsyncClient` with `stream()` context manager
* Parse each NDJSON line and yield the `response` token chunk
* Track:
  * `start_time` — before the request
  * `first_token_time` — time to first token (TTFT)
  * `total_tokens` — count of `eval_count` from final response chunk
  * `total_duration` — from `total_duration` field in final chunk (nanoseconds → ms)
  * `tokens_per_second` — `eval_count / eval_duration` in seconds (from final chunk)

### `backend/schemas/eval.py`

```python
from pydantic import BaseModel
from typing import List

class EvalRequest(BaseModel):
    models: List[str]
    prompts: List[str]
    system_prompt: str | None = None
    judge_model: str | None = None   # optional: model to score outputs

class PromptResult(BaseModel):
    model: str
    prompt: str
    response: str
    latency_ms: float
    tokens_per_second: float
    total_tokens: int
    ttft_ms: float                   # time to first token
    score: float | None = None       # LLM judge score 0-10
```

### `backend/routes/models.py`

```
GET /models
```

* Call `OllamaService.get_models()`
* Return `{ "models": [...] }`
* If Ollama is unreachable return `503` with message: `"Ollama is not running. Start it with: ollama serve"`

### `backend/routes/evaluate.py`

```
POST /evaluate
Content-Type: application/json
```

This is the  **most important route** . It must use **Server-Sent Events (SSE)** streaming.

Implementation:

* Accept `EvalRequest` body
* For each `prompt` in `request.prompts`:
  * For each `model` in `request.models`:
    * Stream the generation using `OllamaService.stream_generate()`
    * Emit SSE events in this format:

```
event: token
data: {"model": "mistral", "prompt_index": 0, "token": "Hello"}

event: result
data: {"model": "mistral", "prompt_index": 0, "response": "...", "latency_ms": 1240, "tokens_per_second": 87.3, "total_tokens": 142, "ttft_ms": 320, "score": null}

event: done
data: {"message": "evaluation complete"}
```

* Use `fastapi.responses.StreamingResponse` with `media_type="text/event-stream"`
* Add headers: `Cache-Control: no-cache`, `X-Accel-Buffering: no`

**LLM-as-Judge scoring (optional, if `judge_model` is provided):**
After getting the full response for a prompt+model pair, send a scoring request
to Ollama with the judge model:

```
System: You are a strict evaluator. Score the following response from 0 to 10
        based on accuracy, clarity, and relevance. Respond ONLY with a JSON
        object: {"score": <number>, "reason": "<one sentence>"}
User: Prompt: {prompt}\nResponse: {response}
```

Parse the JSON and include `score` in the result event.

---

## Frontend Implementation

### `frontend/types/index.ts`

```typescript
export interface OllamaModel {
  name: string
  size: number
  modified_at: string
}

export interface PromptResult {
  model: string
  promptIndex: number
  prompt: string
  response: string
  latencyMs: number
  tokensPerSecond: number
  totalTokens: number
  ttftMs: number
  score: number | null
}

export interface EvalConfig {
  selectedModels: string[]
  prompts: string[]
  systemPrompt: string
  judgeModel: string | null
  evalName: string
}

export interface EvalSession {
  config: EvalConfig
  results: PromptResult[]
  status: 'idle' | 'running' | 'complete' | 'error'
  progress: {
    currentModel: string
    currentPromptIndex: number
    totalCombinations: number
    completedCombinations: number
  }
  liveTokens: Record<string, string>   // key: `${model}-${promptIndex}`
}
```

### `frontend/store/evalStore.ts`

Use Zustand to create a store with:

**State:**

* `availableModels: OllamaModel[]`
* `session: EvalSession`

**Actions:**

* `setAvailableModels(models)`
* `setConfig(config: EvalConfig)`
* `startEval()` — sets status to `running`, clears previous results
* `appendToken(model, promptIndex, token)` — appends to `liveTokens`
* `addResult(result: PromptResult)` — pushes to `results`
* `setProgress(progress)` — updates progress object
* `completeEval()` — sets status to `complete`
* `resetSession()` — clears everything back to idle

### `frontend/lib/api.ts`

```typescript
const BASE_URL = process.env.NEXT_PUBLIC_API_URL

export async function fetchModels(): Promise<OllamaModel[]> { ... }

export async function streamEvaluation(
  config: EvalConfig,
  onToken: (model: string, promptIndex: number, token: string) => void,
  onResult: (result: PromptResult) => void,
  onDone: () => void,
  onError: (err: string) => void
): Promise<void> {
  // Use fetch() with ReadableStream to consume SSE
  // Parse lines starting with "data:" 
  // Route to correct callback based on "event:" line
}
```

---

## Pages

### `app/page.tsx` — Dashboard

Show:

* App title and tagline: "Benchmark your local LLMs"
* A status indicator: "Ollama connected ✓" or "Ollama not running ✗"
  (fetch from `/models` on mount, if it fails show error state)
* If no session exists: big **"New Evaluation"** button → navigate to `/evaluate`
* If session is complete: summary card showing winner + quick stats +
  **"View Results"** and **"New Evaluation"** buttons

### `app/evaluate/page.tsx` — Evaluation Setup

A multi-section form (no `<form>` tags, use controlled state + onClick):

**Section 1 — Name your eval**

* Text input for eval name (e.g. "Customer Support Test")

**Section 2 — Select Models**

* Fetch available models from `/models` on mount
* Render as a multi-select checkbox list showing model name + size
* If no models found, show: "No models found. Pull a model with: `ollama pull mistral`"

**Section 3 — Add Prompts**

* Textarea to type a prompt + "Add Prompt" button
* Display added prompts as a list with a remove (×) button each
* Also add a "Paste batch" mode: a textarea where user pastes newline-separated
  prompts and clicks "Add All"

**Section 4 — (Optional) System Prompt**

* Collapsible section with a textarea for system prompt

**Section 5 — Scoring**

* Dropdown to select a judge model (same available models list, plus "None")
* If judge model selected, show info: "Responses will be scored 0–10 by this model"

**"Run Evaluation" button**

* Validates: at least 1 model selected, at least 1 prompt added
* Saves config to Zustand store
* Calls `streamEvaluation()` from `lib/api.ts`
* Navigates to `/results`

### `app/results/page.tsx` — Results & Insights

This page has two states:

**Running state:**

* Progress bar: "Running 3/6 combinations..."
* Current operation label: "Testing mistral:7b on prompt 2..."
* Live token stream area for the current model+prompt (shows tokens appearing)

**Complete state — three tabs:**

**Tab 1: Side-by-Side**

* For each prompt, show a card with columns for each model
* Each column shows: full response text, latency badge, tokens/sec badge, score badge
* If score exists, highlight the winner column with a subtle green border

**Tab 2: Metrics**

* Bar chart (Recharts): models on X axis, average latency on Y axis
* Scatter plot: X = avg latency, Y = avg score — each dot is a model
  (top-left = ideal: fast + accurate)
* Table: model | avg score | avg latency | avg tokens/sec | total tokens

**Tab 3: Insights**

* Auto-generated text summary (computed from results, no LLM needed):
  * "Fastest model: mistral at 87 tok/s"
  * "Highest quality: llama3.1:8b with avg score 8.2/10"
  * "Best efficiency (score per second): ..."
  * Per-prompt winner breakdown

---

## Components

### `ModelSelector.tsx`

* Props: `models: OllamaModel[]`, `selected: string[]`, `onChange: (selected: string[]) => void`
* Render checkbox list, show model name + formatted size (e.g. "4.1 GB")
* Show a "Select All" / "Deselect All" toggle

### `PromptInput.tsx`

* Props: `prompts: string[]`, `onAdd: (prompt: string) => void`, `onRemove: (index: number) => void`
* Single prompt textarea + Add button
* Batch paste mode toggle
* Renders prompt list with remove buttons and prompt index number

### `EvalProgress.tsx`

* Props: `progress`, `liveTokens`, `currentCombo: { model, promptIndex }`
* Progress bar showing `completedCombinations / totalCombinations`
* Live streaming text box showing current token output (auto-scrolling)

### `ResultsTable.tsx`

* Props: `results: PromptResult[]`, `models: string[]`
* Groups results by prompt index
* For each prompt: header showing the prompt text, then model columns side by side

### `MetricsChart.tsx`

* Props: `results: PromptResult[]`
* Uses Recharts `BarChart` and `ScatterChart`
* Computes averages per model before rendering

### `InsightsSummary.tsx`

* Props: `results: PromptResult[]`
* Pure computation: derive insights from data and render as readable text cards

---

## Key Implementation Rules

1. **No `<form>` tags anywhere.** Use `onClick` handlers and controlled state only.
2. **SSE parsing in frontend:** Read the stream line by line. Lines starting with
   `event:` set the current event type. Lines starting with `data:` contain the
   JSON payload. Empty lines are separators. Handle all three event types:
   `token`, `result`, `done`.
3. **CORS:** FastAPI must allow `http://localhost:3000` explicitly. Add middleware:
   ```python
   from fastapi.middleware.cors import CORSMiddleware
   app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:3000"],
                      allow_methods=["*"], allow_headers=["*"])
   ```
4. **Ollama cold start:** The first request to a model takes longer to load it
   into memory. The frontend should not treat a slow TTFT as an error —
   show "Loading model into memory..." if TTFT > 5s.
5. **Sequential execution:** Run one model at a time (not parallel) to avoid
   RAM/VRAM overload. The SSE stream naturally handles this — FastAPI processes
   combinations sequentially and the frontend just listens.
6. **Error handling:**
   * If Ollama is unreachable: show banner "Ollama is not running. Run `ollama serve`"
   * If a model fails mid-eval: emit an error SSE event, mark that result as failed,
     continue with remaining combinations
   * If judge scoring fails: set score to null, don't block the result
7. **Responsive layout:** The app must work on both desktop and tablet widths.
   Use Tailwind responsive prefixes (`md:`, `lg:`).
8. **TypeScript strict mode:** All components must be fully typed. No `any`.
   Use the types defined in `types/index.ts`.

---

## Running the Full App

```bash
# Terminal 1 — Start Ollama
ollama serve

# Terminal 2 — Start FastAPI backend
cd backend
uv run uvicorn main:app --reload --port 8000

# Terminal 3 — Start Next.js frontend
cd frontend
npm run dev
```

Open `http://localhost:3000`

---

## What NOT to Build

* No authentication
* No database, no file persistence, no localStorage
* No Docker setup (keep it simple for MVP)
* No model download UI (user pulls models via `ollama pull` themselves)
* No dark/light mode toggle (pick one and stick with it)
* No user accounts or multi-tenancy

---

## Definition of Done (MVP)

The MVP is complete when a user can:

1. Open the app and see which Ollama models they have installed
2. Select 2+ models, add 3+ prompts, optionally pick a judge model
3. Click Run and watch live token output stream in real time
4. See a side-by-side comparison of all responses with latency + quality metrics
5. Read an auto-generated insights summary declaring a winner

That's it. Ship that.
