FROM node:20-slim
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates python3 make g++ ffmpeg curl chromium && rm -rf /var/lib/apt/lists/*
RUN curl -sL https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp -o /usr/local/bin/yt-dlp && chmod +x /usr/local/bin/yt-dlp && yt-dlp --version && ffmpeg -version | head -1
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY . .
ENV PORT=3000
EXPOSE 3000
CMD ["npm", "start"]
