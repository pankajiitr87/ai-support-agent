FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production

# Install production deps first so this layer is cached between code changes
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY src ./src

USER node
EXPOSE 5000
CMD ["node", "src/index.js"]
