FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json* pnpm-lock.yaml* ./
RUN npm install --production || true
COPY src ./src
EXPOSE 8080
CMD ["node", "src/index.js"]
