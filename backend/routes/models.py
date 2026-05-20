from fastapi import APIRouter, HTTPException
from services.ollama import OllamaService

router = APIRouter()

@router.get("/models")
async def get_models():
    try:
        models = await OllamaService.get_models()
        return {"models": models}
    except ConnectionError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
