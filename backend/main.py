from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes import models, evaluate

app = FastAPI(title="LLM Evaluation API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routes
app.include_router(models.router, tags=["Models"])
app.include_router(evaluate.router, tags=["Evaluate"])

@app.get("/")
async def root():
    return {"status": "ok", "message": "LLM Evaluation API is running"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
