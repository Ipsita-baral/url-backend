import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Surgery from './src/models/Surgery.js';
import Doctor from './src/models/Doctor.js';

dotenv.config();

const debugSurgeries = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const total = await Surgery.countDocuments();
    console.log(`Total Surgeries: ${total}`);

    const all = await Surgery.find().populate('surgeon').populate('anesthetist');
    all.forEach(s => {
      console.log(`--- Surgery ${s._id} ---`);
      console.log(`Status: ${s.status}`);
      console.log(`Surgeon: ${s.surgeon?._id} (Assigned? ${!!s.surgeon})`);
      console.log(`Anesthetist: ${s.anesthetist?._id} (Assigned? ${!!s.anesthetist})`);
      console.log(`Doctor Field (Old): ${s.doctor}`);
      console.log(`IsActive: ${s.isActive}`);
    });

    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

debugSurgeries();
