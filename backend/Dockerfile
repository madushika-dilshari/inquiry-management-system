FROM node:22-slim

WORKDIR /app

# Install production dependencies first (cached unless package files change)
COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

# Run as the non-root user that ships with the node image
USER node

EXPOSE 4000
CMD ["node", "src/server.js"]
