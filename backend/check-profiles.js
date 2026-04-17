import mongoose from 'mongoose';
import MarketingAgent from './src/models/MarketingAgent.js';
import User from './src/models/User.js';
import dotenv from 'dotenv';
dotenv.config();

const checkProfiles = async () => {
    await mongoose.connect(process.env.MONGODB_URI);
    const count = await MarketingAgent.countDocuments();
    console.log(`MarketingAgent Profiles: ${count}`);
    const all = await MarketingAgent.find().populate('user', 'email');
    all.forEach(p => console.log(`- Profile for: ${p.user?.email}`));
    process.exit();
};

checkProfiles();
