# --- Stage 1: Install ---
FROM node:lts-alpine AS build-stage
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

# --- Stage 2: Development ---
FROM build-stage AS development
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host"]
