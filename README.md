# MeetMind AI — Full-Stack AI Meeting Summarizer

Multilingual meeting recording, audio enhancement, Faster-Whisper transcription, PyAnnote speaker diarization, Gemini AI summarization, action-item tracking, bilingual Tamil/English translation, meeting chatbot, analytics, and PDF/DOCX/TXT report generation.

## Architecture

- **Frontend (`src/`, `index.html`, `vite.config.js`)**: React 18 + Vite + Framer Motion + Recharts + Axios
- **Backend (`app/`)**: Python FastAPI + Faster-Whisper + Librosa/Noisereduce + PyAnnote Audio + Google GenAI SDK + ReportLab + python-docx + Persistent Local JSON / Supabase

## Quick Start

### 1. Environment Setup
```bash
cp .env.example .env
# Add your GEMINI_API_KEY in .env (and optionally HF_TOKEN, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
```

### 2. Run Backend (FastAPI)
```bash
python -m venv .venv
# Windows: .venv\Scripts\activate | Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
python start_dev.py
```
Backend runs at `http://localhost:8000` (Swagger UI at `http://localhost:8000/docs`).

### 3. Run Frontend (React + Vite)
```bash
npm install
npm run dev
```
Frontend runs at `http://localhost:5173` and connects directly to `http://localhost:8000/api/v1` and `ws://localhost:8000/ws`.
