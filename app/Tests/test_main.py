
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.api.routes import router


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


# Register existing API routes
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


# Echo POST endpoint
@app.post("/echo")
async def echo(data: dict):
    return {
        "received": data.get("text", ""),
        "language": data.get("language", "en"),
    }


# WebSocket live testing endpoint
@app.websocket("/ws/test")
async def websocket_test(websocket: WebSocket):
    await websocket.accept()

    try:
        # Send connection greeting
        await websocket.send_json({
            "event": "connected"
        })

        while True:
            message = await websocket.receive_text()

            # Send transcript response
            await websocket.send_json({
                "event": "transcript",
                "text": message,
            })

    except WebSocketDisconnect:
        print("MeetMind AI WebSocket disconnected")
