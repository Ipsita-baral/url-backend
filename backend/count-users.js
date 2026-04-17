import mongoose from 'mongoose';
import 'dotenv/config';
import User from './src/models/User.js';

async function countUsers() {
    await mongoose.connect(process.env.MONGODB_URI);
    const count = await User.countDocuments({});
    console.log('Total Users in DB:', count);
    const users = await User.find({});
    users.forEach(u => console.log(`- ${u.email} (${u.role}) ID: ${u._id}`));
    process.exit(0);
}

countUsers();
