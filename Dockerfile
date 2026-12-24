# Works on any Docker host: Railway, Koyeb, Fly.io, VPS, Coolify...
FROM node:20-slim

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY . .

# Keep-alive server port (hosts usually override with $PORT)
ENV PORT=3000
EXPOSE 3000

CMD ["npm", "start"]
