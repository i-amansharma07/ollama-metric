from pydantic import BaseModel
from typing import List, Optional

class EvalRequest(BaseModel):
    models: List[str]
    prompts: List[str]
    system_prompt: Optional[str] = None
    judge_model: Optional[str] = None

class PromptResult(BaseModel):
    model: str
    prompt: str
    response: str
    latency_ms: float
    tokens_per_second: float
    total_tokens: int
    ttft_ms: float
    score: Optional[float] = None
