FROM node:22-alpine AS web
WORKDIR /app
COPY frontend/package*.json frontend/
RUN cd frontend && npm ci --no-audit --no-fund
COPY components components
COPY fonts fonts
COPY tokens.css .
COPY frontend frontend
RUN cd frontend && npm run build

FROM python:3.12-slim
WORKDIR /app
COPY backend/requirements.txt backend/
RUN pip install --no-cache-dir -r backend/requirements.txt
COPY backend/app backend/app
COPY backend/evals/results.json backend/evals/results.json
COPY samples samples
COPY --from=web /app/frontend/dist frontend/dist
ENV PYTHONUNBUFFERED=1 DB_PATH=/tmp/selvam.db
CMD ["sh", "-c", "uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port ${PORT:-8000}"]
