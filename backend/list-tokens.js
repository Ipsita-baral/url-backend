import mongoose from 'mongoose';
import 'dotenv/config';
import User from './src/models/User.js';

async function listTokens() {
    await mongoose.connect(process.env.MONGODB_URI);
    const users = await User.find({}).select('+onboardingToken');
    console.log('--- USER TOKEN LIST ---');
    users.forEach(u => {
        if (u.onboardingToken) {
            console.log(`Email: ${u.email} | Token: ${u.onboardingToken} | Status: ${u.onboardingStatus}`);
        }
    });
    process.exit(0);
}

listTokens();
