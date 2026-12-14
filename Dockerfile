FROM node:24-bookworm-slim AS ui
WORKDIR /web
COPY package*.json ./
RUN npm ci
COPY index.html tsconfig.json ./
COPY src src
RUN npm run build

FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd -m lab && mkdir data && chown lab data
COPY lab lab
COPY --from=ui /web/dist dist
USER lab
ENV OLLAMA_URL=http://host.docker.internal:11434
EXPOSE 8765
CMD ["python","-m","uvicorn","lab.api:app","--host","0.0.0.0","--port","8765","--no-access-log"]
