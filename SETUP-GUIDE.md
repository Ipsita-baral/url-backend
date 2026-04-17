# Setup Guide

This guide will help you set up the CI/CD pipeline for your MERN stack application.

## Prerequisites

- GitHub account
- Vercel account (for deployment)
- Node.js 20+ installed locally
- Git installed locally

## Step 1: Repository Setup

### 1.1 Initialize Git Repository (if not already done)
```bash
git init
git add .
git commit -m "Initial commit"
```

### 1.2 Create GitHub Repository
1. Go to GitHub and create a new repository
2. Push your code to GitHub:
```bash
git remote add origin https://github.com/your-username/your-repo-name.git
git branch -M main
git push -u origin main
```

## Step 2: Vercel Setup

### 2.1 Install Vercel CLI
```bash
npm install -g vercel
```

### 2.2 Login to Vercel
```bash
vercel login
```

### 2.3 Link Backend Project
```bash
cd backend
vercel
```
Follow the prompts to link your backend project to Vercel.

### 2.4 Link Frontend Project
```bash
cd frontend
vercel
```
Follow the prompts to link your frontend project to Vercel.

### 2.5 Get Vercel Token
1. Go to https://vercel.com/account/tokens
2. Create a new token
3. Copy the token (you'll need it for GitHub secrets)

## Step 3: GitHub Secrets Configuration

### 3.1 Navigate to Repository Settings
1. Go to your GitHub repository
2. Click on "Settings" tab
3. In the left sidebar, click "Secrets and variables"
4. Click "Actions"

### 3.2 Add Required Secrets

Click "New repository secret" and add the following:

#### Backend Secrets
- **Name**: `VERCEL_TOKEN`
  - **Value**: Your Vercel token from Step 2.5

#### Frontend Secrets
- **Name**: `VERCEL_TOKEN`
  - **Value**: Same Vercel token (can be shared)
  
- **Name**: `VITE_API_URL`
  - **Value**: Your production backend URL
  - Example: `https://your-backend.vercel.app`
  
- **Name**: `VITE_API_URL_STAGING`
  - **Value**: Your staging backend URL
  - Example: `https://your-backend-staging.vercel.app`

## Step 4: Environment Variables Setup

### 4.1 Backend Environment Variables

1. Copy the example environment file:
```bash
cd backend
cp .env.example .env
```

2. Edit `.env` and fill in your values:
```env
PORT=8000
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/database
CORS_ORIGIN=http://localhost:5173
ACCESS_TOKEN_SECRET=your-secret-key-here
ACCESS_TOKEN_EXPIRY=1d
REFRESH_TOKEN_SECRET=your-refresh-secret-here
REFRESH_TOKEN_EXPIRY=10d
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

3. Add these same variables to Vercel:
```bash
cd backend
vercel env add MONGODB_URI
vercel env add ACCESS_TOKEN_SECRET
vercel env add REFRESH_TOKEN_SECRET
vercel env add CLOUDINARY_CLOUD_NAME
vercel env add CLOUDINARY_API_KEY
vercel env add CLOUDINARY_API_SECRET
```

### 4.2 Frontend Environment Variables

1. Copy the example environment file:
```bash
cd frontend
cp .env.example .env
```

2. Edit `.env` and set your API URL:
```env
VITE_API_URL=http://localhost:8000
```

3. For production, set the environment variable in Vercel:
```bash
cd frontend
vercel env add VITE_API_URL
```

## Step 5: Branch Protection (Recommended)

### 5.1 Protect Main Branch
1. Go to repository Settings > Branches
2. Click "Add rule" for `main` branch
3. Enable:
   - Require a pull request before merging
   - Require approvals (1 or more)
   - Require status checks to pass before merging
   - Require branches to be up to date before merging

### 5.2 Protect Develop Branch
1. Add rule for `develop` branch
2. Enable:
   - Require a pull request before merging
   - Require status checks to pass before merging

## Step 6: Test the Pipeline

### 6.1 Test Backend Pipeline
1. Create a new branch:
```bash
git checkout -b test-backend-pipeline
```

2. Make a small change to backend code
3. Commit and push:
```bash
git add .
git commit -m "Test backend pipeline"
git push origin test-backend-pipeline
```

4. Create a pull request to `develop`
5. Watch the CI pipeline run in the Actions tab

### 6.2 Test Frontend Pipeline
1. Create a new branch:
```bash
git checkout -b test-frontend-pipeline
```

2. Make a small change to frontend code
3. Commit and push:
```bash
git add .
git commit -m "Test frontend pipeline"
git push origin test-frontend-pipeline
```

4. Create a pull request to `develop`
5. Watch the CI pipeline run in the Actions tab

### 6.3 Test Staging Deployment
1. Merge your test branch to `develop`
2. Watch the staging deployment run automatically
3. Check your Vercel dashboard for the staging URLs

### 6.4 Test Production Deployment
1. Create a pull request from `develop` to `main`
2. After approval and merge, watch the production deployment run
3. Check your Vercel dashboard for the production URLs

## Step 7: Custom Domain (Optional)

### 7.1 Backend Custom Domain
1. Go to Vercel dashboard
2. Select your backend project
3. Go to Settings > Domains
4. Add your custom domain
5. Update `VITE_API_URL` in GitHub secrets

### 7.2 Frontend Custom Domain
1. Go to Vercel dashboard
2. Select your frontend project
3. Go to Settings > Domains
4. Add your custom domain

## Troubleshooting

### Pipeline Fails on Linting
**Problem**: ESLint or Prettier checks fail
**Solution**:
```bash
# For frontend
cd frontend
npm run lint

# For backend
cd backend
npx prettier --write "src/**/*.js"
```

### Deployment Fails
**Problem**: Vercel deployment fails
**Solution**:
1. Check Vercel token is valid
2. Verify project is linked correctly
3. Check environment variables are set in Vercel

### Environment Variables Not Working
**Problem**: App can't connect to database or API
**Solution**:
1. Verify `.env` file exists and has correct values
2. Check Vercel environment variables are set
3. Ensure `VITE_API_URL` is correct for frontend

### Build Fails
**Problem**: Build process fails
**Solution**:
1. Check all dependencies are installed: `npm ci`
2. Verify Node.js version is 20+
3. Check for syntax errors in code

## Maintenance

### Regular Tasks
- [ ] Update dependencies monthly
- [ ] Rotate secrets quarterly
- [ ] Review and update environment variables
- [ ] Monitor deployment logs
- [ ] Check for security vulnerabilities

### Updating Dependencies
```bash
# Check for outdated packages
npm outdated

# Update packages
npm update

# For major updates
npm install package-name@latest
```

## Support Resources

- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [Vercel Documentation](https://vercel.com/docs)
- [Node.js Documentation](https://nodejs.org/en/docs/)
- [React Documentation](https://react.dev/)
- [Express Documentation](https://expressjs.com/)

## Quick Reference

### Useful Commands
```bash
# Local development
npm run dev

# Build for production
npm run build

# Run linting
npm run lint

# Format code (backend)
npx prettier --write "src/**/*.js"

# Deploy manually to Vercel
vercel --prod
```

### Workflow Triggers
- **Backend CI**: Push/PR to main/develop (backend changes only)
- **Frontend CI**: Push/PR to main/develop (frontend changes only)
- **Staging**: Push to develop or manual trigger
- **Production**: Push to main (after PR approval)
