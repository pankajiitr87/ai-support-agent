# Stage 1: build the static files
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_APP_NAME="Acme Support"
ARG VITE_API_URL="/api"
ENV VITE_APP_NAME=$VITE_APP_NAME VITE_API_URL=$VITE_API_URL
RUN npm run build

# Stage 2: serve them with nginx, which also proxies /api to the server
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
