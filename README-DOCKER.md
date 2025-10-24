# Banco Application - Docker Deployment Guide

This guide provides instructions for deploying the Banco banking application using Docker in a professional production environment.

## Architecture Overview

The application consists of three main services:
- **PostgreSQL Database** (port 5432)
- **.NET 9.0 Backend API** (port 5014)
- **Angular 20 Frontend** (port 80)

## Prerequisites

- Docker Engine 20.10+
- Docker Compose 2.0+
- Git
- 4GB+ available RAM
- 10GB+ available disk space

## Quick Start

1. **Clone and navigate to the repository:**
   ```bash
   git clone <repository-url>
   cd devsu
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env file with your preferred passwords
   ```

3. **Deploy the application:**
   ```bash
   docker-compose up -d
   ```

4. **Verify deployment:**
   ```bash
   docker-compose ps
   docker-compose logs
   ```

5. **Access the application:**
   - Frontend: http://localhost
   - Backend API: http://localhost:5014
   - Swagger Documentation: http://localhost:5014/swagger

## Environment Configuration

### Environment Variables (.env)

```env
# PostgreSQL Configuration
POSTGRES_DB=banco
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres-admin-pass.123

# Application Database User
BANCO_USER=bancotest
BANCO_PASSWORD=my-test-pass.00
```

### Security Considerations

- Change default passwords in production
- Use secrets management for sensitive data
- Enable HTTPS/TLS encryption
- Implement proper firewall rules

## Deployment Commands

### Full Deployment
```bash
# Build and start all services
docker-compose up -d --build

# View logs
docker-compose logs -f

# Check service status
docker-compose ps
```

### Individual Service Management
```bash
# Start specific service
docker-compose up -d postgres
docker-compose up -d backend
docker-compose up -d frontend

# Restart service
docker-compose restart backend

# Scale services (if needed)
docker-compose up -d --scale backend=2
```

### Database Management
```bash
# Access PostgreSQL CLI
docker-compose exec postgres psql -U postgres -d banco

# Backup database
docker-compose exec postgres pg_dump -U postgres banco > backup.sql

# Restore database
docker-compose exec -T postgres psql -U postgres banco < backup.sql
```

## Health Checks and Monitoring

### Health Check Endpoints
- **Backend Health**: http://localhost:5014/health
- **Frontend Health**: http://localhost/health
- **Database**: Automatic health checks via Docker

### Monitoring Commands
```bash
# Check service health
docker-compose ps

# View resource usage
docker stats

# Check logs
docker-compose logs -f [service-name]
```

## Troubleshooting

### Common Issues

1. **Port Conflicts**
   ```bash
   # Check port usage
   netstat -tulpn | grep :80
   netstat -tulpn | grep :5014
   
   # Modify ports in docker-compose.yml if needed
   ```

2. **Database Connection Issues**
   ```bash
   # Check database logs
   docker-compose logs postgres
   
   # Verify database is ready
   docker-compose exec postgres pg_isready -U postgres
   ```

3. **Build Issues**
   ```bash
   # Clean build cache
   docker system prune -a
   
   # Rebuild specific service
   docker-compose build --no-cache backend
   ```

### Service Recovery
```bash
# Stop all services
docker-compose down

# Remove volumes (caution: data loss)
docker-compose down -v

# Full restart
docker-compose up -d --build
```

## Production Optimization

### Performance Tuning

1. **Database Optimization**
   - Increase shared_buffers in PostgreSQL
   - Configure connection pooling
   - Set appropriate work_mem

2. **Backend Optimization**
   - Configure connection string pooling
   - Enable response compression
   - Set appropriate thread pool sizes

3. **Frontend Optimization**
   - Enable Gzip compression (configured in nginx)
   - Configure proper caching headers
   - Use CDN for static assets

### Security Hardening

1. **Container Security**
   - Use non-root users (implemented)
   - Scan images for vulnerabilities
   - Keep base images updated

2. **Network Security**
   - Use custom networks (implemented)
   - Implement proper firewall rules
   - Use reverse proxy with SSL termination

3. **Data Security**
   - Encrypt data at rest
   - Use secure passwords
   - Implement backup encryption

## Backup and Recovery

### Automated Backup Script
```bash
#!/bin/bash
# backup.sh
DATE=$(date +%Y%m%d_%H%M%S)
docker-compose exec postgres pg_dump -U postgres banco > "backup_$DATE.sql"
```

### Recovery Process
```bash
# Stop application
docker-compose stop backend frontend

# Restore database
docker-compose exec -T postgres psql -U postgres banco < backup_file.sql

# Start application
docker-compose start backend frontend
```

## Scaling and High Availability

### Load Balancing
```yaml
# Example nginx load balancer configuration
upstream backend_pool {
    server backend1:5014;
    server backend2:5014;
}
```

### Database High Availability
- Consider PostgreSQL replication
- Implement connection pooling (PgBouncer)
- Use managed database services for production

## Maintenance

### Regular Maintenance Tasks
```bash
# Update images
docker-compose pull
docker-compose up -d

# Clean unused resources
docker system prune

# Log rotation
docker-compose logs --since 24h > daily_logs.txt
```

### Version Updates
1. Test updates in staging environment
2. Backup production data
3. Deploy with rolling updates
4. Verify application functionality

## Support and Logs

### Log Locations
- Application logs: `docker-compose logs [service]`
- Database logs: `docker-compose logs postgres`
- System logs: `/var/log/docker`

### Debug Mode
```bash
# Run with debug logging
ASPNETCORE_ENVIRONMENT=Development docker-compose up
```

## Contact Information

For technical support or questions about this deployment:
- Check application logs first
- Review this documentation
- Contact the development team

---

**Last Updated**: October 2024
**Docker Compose Version**: 3.8
**Application Version**: 1.0.0