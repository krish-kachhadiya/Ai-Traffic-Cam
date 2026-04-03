# AI TrafficCam

AI TrafficCam is a three-tier traffic violation detection system with a React frontend, an Express/Sequelize backend, and a FastAPI AI service for video analysis.

## What It Does

- Accepts traffic video uploads from police users.
- Processes video frames with the AI service to detect violations.
- Stores evidence and violations for human review.
- Supports citizen, police, and admin roles.

## Project Structure

- `frontend/` - React + Vite UI
- `backend/` - Node.js/Express API and database access
- `ai-service/` - FastAPI + YOLO-based analysis service

## Local Setup

1. Create environment files from the examples:
	- `backend/.env` from `backend/.env.example`
	- `ai-service/.env` from `ai-service/.env.example`
	- `frontend/.env` from `frontend/.env.example`
2. Fill in the required values for your local environment.
3. Start the backend, AI service, and frontend separately, or use `docker-compose.yml`.

## Required Environment Variables

Backend:

- `DATABASE_URL`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `AI_SERVICE_API_KEY`
- `RESEND_API_KEY`
- `FRONTEND_URL`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`

AI Service:

- `API_KEY`
- `BACKEND_URL`
- `DATABASE_URL` if you fetch rules from Postgres
- `CLOUDINARY_URL` if evidence uploads are enabled

Frontend:

- `VITE_API_URL`

## Security Notes

- Do not commit `.env` files.
- Regenerate any secret that was ever committed before publishing the repository.
- Review `docker-compose.yml` before public release; it should only reference environment variables, not embed real credentials.
- Demo credentials in the seed and verification scripts are dummy accounts for local demo use only.

## Deployment

Use the backend, frontend, and AI service `.env.example` files as your source of truth for required variables. The application expects secrets to be injected at runtime, not stored in source control.