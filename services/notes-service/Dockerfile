FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json* pnpm-lock.yaml* ./
RUN npm install --production || true
COPY src ./src
EXPOSE 3001
CMD ["node", "src/index.js"]
