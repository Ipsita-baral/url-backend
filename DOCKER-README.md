# Docker Deployment Guide

This guide covers Docker-based deployment for the MERN stack application.

## Overview

The application uses Docker for containerization and deployment. Docker provides:
- Consistent environments across development, staging, and production
- Easy scaling and deployment
- Isolated services (MongoDB, Backend, Frontend, Nginx)

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Docker Network                            │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   MongoDB    │  │   Backend    │  │  Frontend    │      │
│  │   Port 27017 │  │   Port 8000  │  │  Port 80     │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│         │                  │                  │              │
│         └──────────────────┴──────────────────┘              │
│                           │                                  │
│                    ┌──────────────┐                          │
│                    │    Nginx     │                          │
│                    │  Port 80/443 │                          │
│                    └──────────────┘                          │
│                           │                                  │
└───────────────────────────┼──────────────────────────────────┘
                            │
                       External Access
```

## Docker Files

### Backend Dockerfile
- **Location**: [`backend/Dockerfile`](backend/Dockerfile)
- **Multi-stage build** for optimized production image
- **Security**: Runs as non-root user
- **Health check**: Monitors application health

### Frontend Dockerfile
- **Location**: [`frontend/Dockerfile`](frontend/Dockerfile)
- **Multi-stage build** with Nginx for serving
- **Optimized**: Static assets served by Nginx
- **Health check**: Monitors Nginx health

### Docker Compose Files
- **Development**: [`docker-compose.yml`](docker-compose.yml)
- **Production**: [`docker-compose.prod.yml`](docker-compose.prod.yml)

### Nginx Configuration
- **Location**: [`nginx/nginx.conf`](nginx/nginx.conf)
- **Reverse proxy** for backend and frontend
- **Rate limiting** for API endpoints
- **SSL/TLS support** (commented, ready to enable)

## Quick Start

### Prerequisites
- Docker Desktop installed
- Docker Compose installed
- Git installed

### Local Development

1. **Clone the repository**
```bash
git clone <your-repo-url>
cd <your-repo-name>
```

2. **Create environment file**
```bash
cp .env.example .env
```

3. **Edit .env file with your values**
```env
MONGO_USERNAME=admin
MONGO_PASSWORD=your-secure-password
MONGO_DATABASE=mern-app
ACCESS_TOKEN_SECRET=your-access-token-secret
REFRESH_TOKEN_SECRET=your-refresh-token-secret
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
CORS_ORIGIN=http://localhost:3000
```

4. **Start the application**
```bash
docker-compose up -d
```

5. **Access the application**
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- MongoDB: localhost:27017

6. **View logs**
```bash
docker-compose logs -f
```

7. **Stop the application**
```bash
docker-compose down
```

### Production Deployment

1. **Create production environment file**
```bash
cp .env.example .env.prod
```

2. **Edit .env.prod with production values**
```env
MONGO_USERNAME=admin
MONGO_PASSWORD=very-secure-password-here
MONGO_DATABASE=mern-app-prod
ACCESS_TOKEN_SECRET=production-access-token-secret
REFRESH_TOKEN_SECRET=production-refresh-token-secret
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
CORS_ORIGIN=https://your-domain.com
```

3. **Start production services**
```bash
docker-compose -f docker-compose.prod.yml --env-file .env.prod up -d
```

## Docker Commands

### Basic Commands

```bash
# Start services
docker-compose up -d

# Stop services
docker-compose down

# View running containers
docker-compose ps

# View logs
docker-compose logs -f

# View logs for specific service
docker-compose logs -f backend

# Restart services
docker-compose restart

# Rebuild and start
docker-compose up -d --build
```

### Development Commands

```bash
# Start with fresh database
docker-compose down -v
docker-compose up -d

# Access MongoDB shell
docker exec -it mongodb mongosh -u admin -p password

# Access backend container
docker exec -it backend sh

# Access frontend container
docker exec -it frontend sh

# View resource usage
docker stats
```

### Production Commands

```bash
# Start production services
docker-compose -f docker-compose.prod.yml up -d

# View production logs
docker-compose -f docker-compose.prod.yml logs -f

# Scale backend service
docker-compose -f docker-compose.prod.yml up -d --scale backend=3

# Update images
docker-compose -f docker-compose.prod.yml pull
docker-compose -f docker-compose.prod.yml up -d
```

## CI/CD Integration

### GitHub Actions Workflow

The Docker deployment workflow (`.github/workflows/docker-deploy.yml`) includes:

1. **Build Jobs**
   - Builds backend and frontend Docker images
   - Pushes to GitHub Container Registry (ghcr.io)
   - Uses Docker layer caching for faster builds

2. **Deployment Jobs**
   - Automatic deployment to staging on push to `develop`
   - Automatic deployment to production on push to `main`
   - Manual deployment option via workflow dispatch

### Required Secrets

Configure these in GitHub repository settings:

```bash
# Staging
STAGING_HOST=your-staging-server-ip
STAGING_USERNAME=your-staging-username
STAGING_SSH_KEY=your-staging-ssh-key

# Production
PRODUCTION_HOST=your-production-server-ip
PRODUCTION_USERNAME=your-production-username
PRODUCTION_SSH_KEY=your-production-ssh-key

# Docker Registry (automatic)
GITHUB_TOKEN=automatic (provided by GitHub)
```

## Environment Variables

### Backend Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `NODE_ENV` | Node environment | Yes |
| `PORT` | Server port | Yes |
| `MONGODB_URI` | MongoDB connection string | Yes |
| `CORS_ORIGIN` | Allowed CORS origin | Yes |
| `ACCESS_TOKEN_SECRET` | JWT access token secret | Yes |
| `ACCESS_TOKEN_EXPIRY` | Access token expiry | Yes |
| `REFRESH_TOKEN_SECRET` | JWT refresh token secret | Yes |
| `REFRESH_TOKEN_EXPIRY` | Refresh token expiry | Yes |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | Yes |
| `CLOUDINARY_API_KEY` | Cloudinary API key | Yes |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | Yes |

### Frontend Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `VITE_API_URL` | Backend API URL | Yes |

### MongoDB Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `MONGO_USERNAME` | MongoDB admin username | Yes |
| `MONGO_PASSWORD` | MongoDB admin password | Yes |
| `MONGO_DATABASE` | MongoDB database name | Yes |

## Security Best Practices

### 1. Use Non-Root Users
Both backend and frontend containers run as non-root users for security.

### 2. Secrets Management
- Never commit `.env` files to version control
- Use Docker secrets for sensitive data in production
- Rotate secrets regularly

### 3. Network Isolation
- Services communicate through internal Docker network
- Only necessary ports are exposed to host

### 4. Resource Limits
Production docker-compose includes resource limits:
```yaml
deploy:
  resources:
    limits:
      memory: 1G
    reservations:
      memory: 512M
```

### 5. Health Checks
All services include health checks for monitoring and automatic restart.

## Troubleshooting

### Container Won't Start

**Problem**: Container exits immediately
**Solution**:
```bash
# Check logs
docker-compose logs <service-name>

# Check container status
docker-compose ps

# Restart with fresh build
docker-compose down
docker-compose up -d --build
```

### Database Connection Issues

**Problem**: Backend can't connect to MongoDB
**Solution**:
```bash
# Check MongoDB is running
docker-compose ps mongodb

# Check MongoDB logs
docker-compose logs mongodb

# Verify environment variables
docker exec backend env | grep MONGODB_URI

# Test connection
docker exec -it mongodb mongosh -u admin -p password
```

### Port Already in Use

**Problem**: Port 8000 or 3000 already in use
**Solution**:
```bash
# Find process using port
lsof -i :8000
lsof -i :3000

# Kill process
kill -9 <PID>

# Or change ports in docker-compose.yml
ports:
  - "8001:8000"  # Change host port
```

### Build Failures

**Problem**: Docker build fails
**Solution**:
```bash
# Clear Docker cache
docker system prune -a

# Rebuild without cache
docker-compose build --no-cache

# Check disk space
df -h
```

### Memory Issues

**Problem**: Container runs out of memory
**Solution**:
```bash
# Increase memory limits in docker-compose.prod.yml
deploy:
  resources:
    limits:
      memory: 2G

# Or increase Docker Desktop memory allocation
```

## Performance Optimization

### 1. Use Multi-Stage Builds
Both Dockerfiles use multi-stage builds to reduce image size.

### 2. Enable Docker Layer Caching
CI/CD workflow uses GitHub Actions cache for Docker layers.

### 3. Optimize Nginx
Nginx configuration includes:
- Gzip compression
- Static asset caching
- Connection pooling

### 4. Database Indexing
Ensure MongoDB indexes are created for frequently queried fields.

### 5. Monitor Resource Usage
```bash
# View resource usage
docker stats

# Monitor specific container
docker stats backend
```

## Backup and Recovery

### MongoDB Backup

```bash
# Create backup
docker exec mongodb mongodump --username admin --password password --authenticationDatabase admin --out /backup

# Copy backup to host
docker cp mongodb:/backup ./backup

# Restore backup
docker exec mongodb mongorestore --username admin --password password --authenticationDatabase admin /backup
```

### Volume Backup

```bash
# Backup volume
docker run --rm -v mongodb_data:/data -v $(pwd):/backup alpine tar czf /backup/mongodb_backup.tar.gz /data

# Restore volume
docker run --rm -v mongodb_data:/data -v $(pwd):/backup alpine tar xzf /backup/mongodb_backup.tar.gz -C /
```

## Scaling

### Horizontal Scaling

```bash
# Scale backend to 3 instances
docker-compose -f docker-compose.prod.yml up -d --scale backend=3

# Scale frontend to 2 instances
docker-compose -f docker-compose.prod.yml up -d --scale frontend=2
```

### Load Balancing

Nginx automatically load balances across scaled instances.

## Monitoring

### Health Checks

All services include health checks:
- Backend: HTTP health endpoint
- Frontend: Nginx health endpoint
- MongoDB: Ping command

### Logs

```bash
# View all logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f backend

# View last 100 lines
docker-compose logs --tail=100 backend
```

### Metrics

Consider adding monitoring tools:
- Prometheus for metrics collection
- Grafana for visualization
- ELK Stack for log aggregation

## Additional Resources

- [Docker Documentation](https://docs.docker.com/)
- [Docker Compose Documentation](https://docs.docker.com/compose/)
- [Nginx Documentation](https://nginx.org/en/docs/)
- [MongoDB Docker Documentation](https://hub.docker.com/_/mongo)
