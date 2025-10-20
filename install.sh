#!/bin/bash

# Installation script for GitHub Trending News

set -e

echo "🚀 Installing GitHub Trending News..."
echo ""

# Check Node.js version
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 16+ first."
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 16 ]; then
    echo "❌ Node.js version 16 or higher is required. Current: $(node -v)"
    exit 1
fi

echo "✅ Node.js version: $(node -v)"

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
npm install

# Create directories
echo ""
echo "📁 Creating directories..."
mkdir -p data
mkdir -p output
mkdir -p output/archive
mkdir -p logs

# Create .env file if not exists
if [ ! -f .env ]; then
    echo ""
    echo "📝 Creating .env file from template..."
    cp .env.example .env
    echo "⚠️  Please edit .env file and add your GitHub token (optional but recommended)"
fi

# Test database connection
echo ""
echo "🗄️  Initializing database..."
node -e "import('./src/storage/index.js').then(m => { const s = new m.default(); s.close(); console.log('✅ Database initialized successfully'); })"

echo ""
echo "✅ Installation completed successfully!"
echo ""
echo "Next steps:"
echo "  1. Edit .env file and add your GitHub token (optional)"
echo "  2. Run 'npm start' to start the scheduled service"
echo "  3. Or run 'npm run collect' to manually collect data"
echo ""
