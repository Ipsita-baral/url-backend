# CI/CD Pipeline Documentation

This document describes the CI/CD pipelines configured for the MERN stack application.

## Overview

The project uses GitHub Actions for continuous integration and deployment. There are separate pipelines for the backend and frontend, with staging and production deployment workflows.

## Pipeline Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    GitHub Repository                         │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│              GitHub Actions Workflows                        │
├─────────────────────────────────────────────────────────────┤
│  backend-ci.yml    │  frontend-ci.yml   │  staging-deploy.yml│
└─────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────┴───────────────┐
              ▼                               ▼
┌─────────────────────────┐     ┌─────────────────────────┐
│   Backend Pipeline      │     │   Frontend Pipeline     │
├─────────────────────────┤     ├─────────────────────────┤
│ 1. Install dependencies │     │ 1. Install dependencies │
│ 2. Prettier check       │     │ 2. ESLint check         │
│ 3. Syntax validation    │     │ 3. Build project        │
│ 4. Deploy to Vercel     │     │ 4. Deploy to Vercel     │
└─────────────────────────┘     └─────────────────────────┘
```

## Workflows

### 1. Backend CI/CD (`backend-ci.yml`)

**Triggers:**
- Push to `main` or `develop` branches (only when files in `backend/` change)
- Pull requests to `main` or `develop` branches

**Jobs:**
- **lint-and-test**: Runs code quality checks
  - Installs dependencies with `npm ci`
  - Runs Prettier to check code formatting
  - Validates JavaScript syntax with `node --check`
  
- **deploy-backend**: Deploys to production (only on `main` branch)
  - Installs Vercel CLI
  - Pulls Vercel environment configuration
  - Builds the project
  - Deploys to Vercel production

### 2. Frontend CI/CD (`frontend-ci.yml`)

**Triggers:**
- Push to `main` or `develop` branches (only when files in `frontend/` change)
- Pull requests to `main` or `develop` branches

**Jobs:**
- **lint-and-build**: Runs code quality checks and builds
  - Installs dependencies with `npm ci`
  - Runs ESLint for code quality
  - Builds the project with Vite
  - Uploads build artifacts for 7 days
  
- **deploy-frontend**: Deploys to production (only on `main` branch)
  - Installs Vercel CLI
  - Pulls Vercel environment configuration
  - Builds the project
  - Deploys to Vercel production

### 3. Staging Deployment (`staging-deploy.yml`)

**Triggers:**
- Push to `develop` branch
- Manual workflow dispatch with options to deploy backend and/or frontend

**Jobs:**
- **deploy-backend-staging**: Deploys backend to staging environment
  - Runs all linting and validation checks
  - Deploys to Vercel preview environment
  
- **deploy-frontend-staging**: Deploys frontend to staging environment
  - Runs ESLint and builds the project
  - Deploys to Vercel preview environment

## Required Secrets

Configure these secrets in your GitHub repository settings (`Settings > Secrets and variables > Actions`):

### Backend Secrets
- `VERCEL_TOKEN`: Your Vercel authentication token
  - Generate at: https://vercel.com/account/tokens

### Frontend Secrets
- `VERCEL_TOKEN`: Your Vercel authentication token (can be same as backend)
- `VITE_API_URL`: Production API URL (e.g., `https://your-backend.vercel.app`)
- `VITE_API_URL_STAGING`: Staging API URL (e.g., `https://your-backend-staging.vercel.app`)

## Environment Variables

### Backend (.env)
```env
PORT=8000
MONGODB_URI=mongodb://localhost:27017/your-database
CORS_ORIGIN=http://localhost:5173
ACCESS_TOKEN_SECRET=your-access-token-secret
ACCESS_TOKEN_EXPIRY=1d
REFRESH_TOKEN_SECRET=your-refresh-token-secret
REFRESH_TOKEN_EXPIRY=10d
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

### Frontend (.env)
```env
VITE_API_URL=http://localhost:8000
```

## Deployment Flow

### Development Workflow
1. Create a feature branch from `develop`
2. Make changes and push to your branch
3. Create a pull request to `develop`
4. CI pipeline runs automatically
5. After merge to `develop`, staging deployment runs automatically
6. Test on staging environment

### Production Deployment
1. Create a pull request from `develop` to `main`
2. CI pipeline runs and validates changes
3. After merge to `main`, production deployment runs automatically
4. Both backend and frontend are deployed to Vercel production

### Manual Staging Deployment
1. Go to Actions tab in GitHub
2. Select "Staging Deployment" workflow
3. Click "Run workflow"
4. Choose which components to deploy
5. Click "Run workflow"

## Monitoring and Debugging

### View Workflow Runs
1. Go to the "Actions" tab in your GitHub repository
2. Click on a workflow run to see details
3. View logs for each job and step

### Common Issues

**Build Failures:**
- Check if all dependencies are properly installed
- Verify environment variables are set correctly
- Review linting errors in the logs

**Deployment Failures:**
- Verify Vercel token is valid and has proper permissions
- Check if Vercel project is properly configured
- Ensure environment variables are set in Vercel dashboard

**Linting Failures:**
- Run `npm run lint` locally to fix issues
- For backend, run `npx prettier --write "src/**/*.js"` to format code

## Best Practices

1. **Always create pull requests** before merging to main
2. **Test on staging** before deploying to production
3. **Keep secrets secure** and rotate them regularly
4. **Monitor deployment logs** for any issues
5. **Use meaningful commit messages** for better tracking
6. **Keep dependencies updated** to avoid security vulnerabilities

## Local Development

### Backend
```bash
cd backend
npm install
npm run dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Support

For issues with the CI/CD pipeline:
1. Check the GitHub Actions logs
2. Verify all secrets are configured correctly
3. Ensure Vercel projects are properly set up
4. Review this documentation for troubleshooting steps
