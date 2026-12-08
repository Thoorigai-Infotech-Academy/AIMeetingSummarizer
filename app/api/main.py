from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router
from app.config import settings

app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description=(
        "MeetMind AI — Multilingual Meeting Transcription, "
        "Diarization & Gemini Knowledge Base API"
    ),
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Existing API routes
app.include_router(router, prefix="/api/v1")


# Health check
@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": settings.APP_NAME,
        "whisper_model": settings.WHISPER_MODEL_SIZE,
        "gemini_model": settings.GEMINI_MODEL,
        "streaming_enabled": True,
    }


# Echo test endpoint
@app.post("/echo")
async def echo(data: dict):
    return {
        "text": data.get("text", ""),
        "language": data.get("language", "en"),
    }


# WebSocket test endpoint
@app.websocket("/ws/test")
async def websocket_test(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            message = await websocket.receive_text()
            await websocket.send_text(message)
    except WebSocketDisconnect:
        print("WebSocket client disconnected")