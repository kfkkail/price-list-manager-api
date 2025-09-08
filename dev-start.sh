#!/bin/bash

echo "🚀 Starting Price List Manager API in development mode..."

# Check if .env exists
if [ ! -f .env ]; then
    echo "⚠️  .env file not found. Creating from template..."
    cp env.example .env
    echo "✅ .env file created. Please update database credentials if needed."
fi

# Check if PostgreSQL is running
if ! docker ps | grep -q "price-list-postgres"; then
    echo "🐘 Starting PostgreSQL database..."
    docker-compose up -d postgres
    echo "⏳ Waiting for database to be ready..."
    sleep 5
fi

# Start the development server
echo "🔥 Starting development server..."
yarn dev
