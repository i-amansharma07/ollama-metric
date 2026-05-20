import os
import json
import time
import httpx
from typing import AsyncGenerator, List, Optional
from dotenv import load_dotenv

load_dotenv()

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")

class OllamaService:
    @staticmethod
    async def get_models() -> List[str]:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(f"{OLLAMA_BASE_URL}/api/tags")
                response.raise_for_status()
                data = response.json()
                return [model["name"] for model in data.get("models", [])]
        except (httpx.ConnectError, httpx.HTTPStatusError) as e:
            print(f"Error fetching models: {e}")
            raise ConnectionError("Ollama is not running. Start it with: ollama serve")

    @staticmethod
    async def stream_generate(
        model: str, 
        prompt: str, 
        system_prompt: Optional[str] = None
    ) -> AsyncGenerator[dict, None]:
        payload = {
            "model": model,
            "prompt": prompt,
            "stream": True
        }
        if system_prompt:
            payload["system"] = system_prompt

        start_time = time.time()
        first_token_time = None
        
        try:
            async with httpx.AsyncClient(timeout=None) as client:
                async with client.stream(
                    "POST", 
                    f"{OLLAMA_BASE_URL}/api/generate", 
                    json=payload
                ) as response:
                    response.raise_for_status()
                    
                    async for line in response.aiter_lines():
                        if not line:
                            continue
                        
                        chunk = json.loads(line)
                        
                        if first_token_time is None:
                            first_token_time = time.time()
                        
                        if not chunk.get("done", False):
                            yield {
                                "event": "token",
                                "data": {
                                    "token": chunk.get("response", "")
                                }
                            }
                        else:
                            # Final chunk contains metrics
                            # total_duration: total time spent generating the response
                            # load_duration: time spent in nanoseconds loading the model
                            # prompt_eval_count: number of tokens in the prompt
                            # prompt_eval_duration: time spent in nanoseconds evaluating the prompt
                            # eval_count: number of tokens in the response
                            # eval_duration: time in nanoseconds spent generating the response
                            
                            total_duration_ns = chunk.get("total_duration", 0)
                            total_duration_ms = total_duration_ns / 1_000_000
                            
                            eval_count = chunk.get("eval_count", 0)
                            eval_duration_ns = chunk.get("eval_duration", 0)
                            
                            # Calculate tokens per second (throughput)
                            # Using eval_duration_ns gives actual generation speed
                            tps = 0
                            if eval_count > 0 and eval_duration_ns > 0:
                                tps = (eval_count / eval_duration_ns) * 1_000_000_000
                            
                            # Time to first token (including model load and prompt eval)
                            ttft_ms = 0
                            if first_token_time:
                                ttft_ms = (first_token_time - start_time) * 1000
                            
                            yield {
                                "event": "result",
                                "data": {
                                    "response": "", # Assembled elsewhere
                                    "latency_ms": max(total_duration_ms, 0),
                                    "tokens_per_second": max(tps, 0),
                                    "total_tokens": max(eval_count, 0),
                                    "ttft_ms": max(ttft_ms, 0)
                                }
                            }
        except Exception as e:
            print(f"Streaming error: {e}")
            yield {
                "event": "error",
                "data": {"message": str(e)}
            }
