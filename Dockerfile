FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY src ./src

# Create directories
RUN mkdir -p data output logs

# Set environment
ENV NODE_ENV=production

# Expose port (if needed for future web interface)
EXPOSE 3000

# Start application
CMD ["node", "src/index.js"]
