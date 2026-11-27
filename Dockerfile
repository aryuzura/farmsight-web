FROM python:3.12-slim
WORKDIR /app
COPY backend/requirements.txt backend/
RUN pip install --no-cache-dir -r backend/requirements.txt
COPY backend/main.py backend/
COPY farmsight_output/csv farmsight_output/csv
WORKDIR /app/backend
CMD uvicorn main:app --host 0.0.0.0 --port $PORT