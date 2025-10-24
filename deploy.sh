#!/bin/bash

# Banco Application Deployment Script
# Usage: ./deploy.sh [start|stop|restart|logs|status|backup]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if docker and docker compose are installed
check_dependencies() {
    if ! command -v docker &> /dev/null; then
        print_error "Docker is not installed. Please install Docker first."
        exit 1
    fi

    if ! command -v docker &> /dev/null || ! docker compose version &> /dev/null; then
        print_error "Docker Compose is not available. Please install Docker Compose plugin."
        exit 1
    fi
}

# Start the application
start_app() {
    print_status "Starting Banco application..."
    
    if [ ! -f .env ]; then
        print_warning ".env file not found. Creating from template..."
        cp .env.example .env 2>/dev/null || print_warning "No .env.example found. Please create .env manually."
    fi
    
    docker compose up -d --build
    
    print_status "Waiting for services to be ready..."
    sleep 10
    
    # Check if services are running
    if docker compose ps | grep -q "Up"; then
        print_status "Application started successfully!"
        print_status "Frontend: http://localhost"
        print_status "Backend API: http://localhost:5014"
        print_status "API Documentation: http://localhost:5014/swagger"
    else
        print_error "Some services failed to start. Check logs with: ./deploy.sh logs"
        exit 1
    fi
}

# Stop the application
stop_app() {
    print_status "Stopping Banco application..."
    docker compose down
    print_status "Application stopped successfully!"
}

# Restart the application
restart_app() {
    print_status "Restarting Banco application..."
    docker compose restart
    print_status "Application restarted successfully!"
}

# Show logs
show_logs() {
    print_status "Showing application logs..."
    docker compose logs -f
}

# Show status
show_status() {
    print_status "Application status:"
    docker compose ps
    
    echo ""
    print_status "Health checks:"
    
    # Check frontend
    if curl -f -s http://localhost/health > /dev/null 2>&1; then
        print_status "✓ Frontend is healthy"
    else
        print_warning "✗ Frontend health check failed"
    fi
    
    # Check backend
    if curl -f -s http://localhost:5014/health > /dev/null 2>&1; then
        print_status "✓ Backend is healthy"
    else
        print_warning "✗ Backend health check failed"
    fi
    
    # Check database
    if docker compose exec -T postgres pg_isready -U postgres > /dev/null 2>&1; then
        print_status "✓ Database is healthy"
    else
        print_warning "✗ Database health check failed"
    fi
}

# Backup database
backup_db() {
    print_status "Creating database backup..."
    
    BACKUP_DIR="./backups"
    mkdir -p $BACKUP_DIR
    
    BACKUP_FILE="$BACKUP_DIR/banco_backup_$(date +%Y%m%d_%H%M%S).sql"
    
    if docker compose exec -T postgres pg_dump -U postgres banco > "$BACKUP_FILE"; then
        print_status "Database backup created: $BACKUP_FILE"
    else
        print_error "Database backup failed!"
        exit 1
    fi
}

# Main script logic
case "${1:-help}" in
    start)
        check_dependencies
        start_app
        ;;
    stop)
        check_dependencies
        stop_app
        ;;
    restart)
        check_dependencies
        restart_app
        ;;
    logs)
        check_dependencies
        show_logs
        ;;
    status)
        check_dependencies
        show_status
        ;;
    backup)
        check_dependencies
        backup_db
        ;;
    help|*)
        echo "Banco Application Deployment Script"
        echo ""
        echo "Usage: $0 [command]"
        echo ""
        echo "Commands:"
        echo "  start     Start the application"
        echo "  stop      Stop the application"
        echo "  restart   Restart the application"
        echo "  logs      Show application logs"
        echo "  status    Show application status and health"
        echo "  backup    Create database backup"
        echo "  help      Show this help message"
        echo ""
        echo "Examples:"
        echo "  $0 start"
        echo "  $0 status"
        echo "  $0 logs"
        ;;
esac