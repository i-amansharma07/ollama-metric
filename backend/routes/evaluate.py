import json
import httpx
import os
from typing import Optional, List
from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse
from services.ollama import OllamaService, OLLAMA_BASE_URL
from schemas.eval import EvalRequest

router = APIRouter()

async def get_judge_score(judge_model: str, prompt: str, response: str) -> Optional[float]:
    judge_prompt = f"""You are a strict evaluator. Score the following response from 0 to 10
based on accuracy, clarity, and relevance. Respond ONLY with a JSON
object: {{"score": <number>, "reason": "<one sentence>"}}

Prompt: {prompt}
Response: {response}"""
    
    payload = {
        "model": judge_model,
        "prompt": judge_prompt,
        "stream": False,
        "format": "json"
    }
    
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(f"{OLLAMA_BASE_URL}/api/generate", json=payload)
            resp.raise_for_status()
            data = resp.json()
            result_text = data.get("response", "{}")
            result_json = json.loads(result_text)
            return float(result_json.get("score", 0))
    except Exception as e:
        print(f"Judge scoring error: {e}")
        return None

@router.post("/evaluate")
async def evaluate(request: EvalRequest):
    async def event_generator():
        for p_idx, prompt in enumerate(request.prompts):
            for model in request.models:
                full_response = ""
                latency_ms = 0
                tps = 0
                total_tokens = 0
                ttft_ms = 0
                
                async for chunk in OllamaService.stream_generate(model, prompt, request.system_prompt):
                    if chunk["event"] == "token":
                        token = chunk["data"]["token"]
                        full_response += token
                        yield f"event: token\ndata: {json.dumps({'model': model, 'prompt_index': p_idx, 'token': token})}\n\n"
                    
                    elif chunk["event"] == "result":
                        latency_ms = chunk["data"]["latency_ms"]
                        tps = chunk["data"]["tokens_per_second"]
                        total_tokens = chunk["data"]["total_tokens"]
                        ttft_ms = chunk["data"]["ttft_ms"]
                    
                    elif chunk["event"] == "error":
                        yield f"event: error\ndata: {json.dumps({'model': model, 'prompt_index': p_idx, 'message': chunk['data']['message']})}\n\n"
                
                # Scoring if requested
                score = None
                if request.judge_model:
                    score = await get_judge_score(request.judge_model, prompt, full_response)
                
                result_data = {
                    "model": model,
                    "prompt_index": p_idx,
                    "response": full_response,
                    "latency_ms": latency_ms,
                    "tokens_per_second": tps,
                    "total_tokens": total_tokens,
                    "ttft_ms": ttft_ms,
                    "score": score
                }
                yield f"event: result\ndata: {json.dumps(result_data)}\n\n"
        
        yield "event: done\ndata: {\"message\": \"evaluation complete\"}\n\n"

    return StreamingResponse(
        event_generator(), 
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive"
        }
    )
