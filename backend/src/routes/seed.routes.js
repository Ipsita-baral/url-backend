import express from 'express';
import { seedDemoData, getDemoCredentials } from '../controllers/seed.controller.js';

const router = express.Router();

// Seed demo data
router.post('/demo', seedDemoData);

// Get demo credentials
router.get('/credentials', getDemoCredentials);

export default router;
