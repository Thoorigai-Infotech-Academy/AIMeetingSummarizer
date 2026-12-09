# AI Meeting Summarizer

Turns meeting recordings into a transcript with speaker labels, a summary, decisions and action items, and a downloadable PDF report.

Thoorigai Infotech Academy internship project (10 days).

## Stack

React, Python FastAPI, Whisper (speech-to-text), a speaker diarization service, Gemini API, Supabase, ReportLab (PDF).

## Team

- Vignesh Waran: frontend
- HariharaSuthan: backend API, database, Gemini summary
- Lingam Moorthi: PDF reports
- Parthiban: audio, Whisper, diarization

## How we work

- Tasks are on the project board (Project 5 in the Thoorigai-Infotech-Academy organisation).
- Work on a branch, open a pull request with "Closes #issue", and ask your lead to review.
- Never push API keys, .env files, real recordings or private data.

## Setup

Setup steps and screenshots will be added here by the team.

## React frontend

The frontend is built with React and Vite. Install dependencies with `npm install`,
copy `.env.example` to `.env`, configure the API and WebSocket URLs, then run
`npm run dev`. Use `npm run build` to create a production build.
