#!/bin/bash

echo "🚀 Setting up Price List Manager API..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker and try again."
    exit 1
fi

# Start PostgreSQL
echo "🐘 Starting PostgreSQL database..."
docker-compose up -d postgres

# Wait for PostgreSQL to be ready
echo "⏳ Waiting for PostgreSQL to be ready..."
sleep 10

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file..."
    cp env.example .env
    # Update the password to match Docker Compose
    sed -i '' 's/DB_PASSWORD=your_password/DB_PASSWORD=postgres/' .env
    echo "✅ .env file created with correct Docker credentials."
else
    echo "✅ .env file already exists."
    # Check if password needs updating
    if grep -q "DB_PASSWORD=your_password" .env; then
        echo "🔄 Updating database password to match Docker configuration..."
        sed -i '' 's/DB_PASSWORD=your_password/DB_PASSWORD=postgres/' .env
        echo "✅ Password updated."
    fi
fi

# Install dependencies
echo "📦 Installing dependencies..."
yarn install

# Run database migration
echo "🗄️ Running database migration..."
yarn db:migrate

# Seed database
echo "🌱 Seeding database..."
yarn db:seed

echo ""
echo "🎉 Setup complete! You can now start the development server:"
echo "   yarn dev"
echo ""
echo "📊 API will be available at: http://localhost:3001"
echo "🔗 Health check: http://localhost:3001/health"
echo ""
echo "To stop the database: docker-compose down"
