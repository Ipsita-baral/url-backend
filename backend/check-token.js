import mongoose from 'mongoose';
import 'dotenv/config';
import User from './src/models/User.js';

async function checkToken() {
    let uri = process.env.MONGODB_URI;
    const DB_NAME = 'Doxerz';
    const queryIndex = uri.indexOf('?');
    if (queryIndex !== -1) {
      const base = uri.substring(0, queryIndex);
      const query = uri.substring(queryIndex);
      uri = `${base}/${DB_NAME}${query}`;
    } else {
      uri = `${uri}/${DB_NAME}`;
    }

    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB:', mongoose.connection.name);

    const token = '5349796b945ffba19b093d69ba3318c810902edfec1153ac1462f41d6eeeb639';
    // Use .select('+onboardingToken') to be sure
    const user = await User.findOne({ onboardingToken: token }).select('+onboardingToken');
    
    if (user) {
        console.log('✅ Found User:', user.email);
        console.log('✅ Token in DB:', user.onboardingToken);
        console.log('✅ Token Comparison:', user.onboardingToken === token);
    } else {
        console.log('❌ No user found with token:', token);
        // Find any pending user to see their tokens
        const pending = await User.findOne({ onboardingStatus: 'pending' }).select('+onboardingToken');
        if (pending) {
            console.log('ℹ️ Random Pending User:', pending.email);
            console.log('ℹ️ Token:', pending.onboardingToken);
        } else {
            console.log('ℹ️ No pending users found at all.');
        }
    }
    process.exit(0);
}

checkToken();
