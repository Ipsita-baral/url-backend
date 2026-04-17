import mongoose from 'mongoose';
import 'dotenv/config';
import User from './src/models/User.js';

async function diagnoseUser() {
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
    
    const userId = '69d37157cd2545440d338d54';
    const user = await User.findById(userId);
    
    if (!user) {
        console.log('❌ User not found with ID:', userId);
        process.exit(0);
    }

    console.log('--- USER DIAGNOSIS ---');
    console.log('Email:', user.email);
    console.log('Role:', user.role);
    console.log('Onboarding Status:', user.onboardingStatus);
    console.log('--- ONBOARDING DATA ---');
    console.log(JSON.stringify(user.onboardingData, null, 2));

    process.exit(0);
}

diagnoseUser();
