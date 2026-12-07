FROM node:22-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    ffmpeg \
    curl \
    ca-certificates \
  && curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp -o /usr/local/bin/yt-dlp \
  && chmod a+rx /usr/local/bin/yt-dlp \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package.json server.mjs ./

# Exposes 7860 (Hugging Face Spaces default) and 8787 (Render / local default).
# server.mjs auto-picks PORT -> 7860 on HF Spaces, or 8787 elsewhere.
EXPOSE 7860 8787

CMD ["node", "server.mjs"]
