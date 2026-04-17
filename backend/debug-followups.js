import mongoose from 'mongoose';
import Lead from './src/models/Lead.js';
import dotenv from 'dotenv';
dotenv.config();

const checkData = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        const leads = await Lead.find({ 
            nextFollowUpDate: { $exists: true, $ne: null },
            status: { $ne: 'not_interested' }
        }).select('patientName nextFollowUpDate status');
        
        console.log('--- Leads with Follow-up Dates ---');
        leads.forEach(l => {
            console.log(`Name: ${l.patientName}, Status: ${l.status}, Date: ${l.nextFollowUpDate}`);
        });
        
        const today = new Date();
        today.setHours(23, 59, 59, 999);
        const due = leads.filter(l => l.nextFollowUpDate <= today);
        console.log(`\nFound ${due.length} leads due for follow-up today (<= ${today.toISOString()})`);
        
        process.exit(0);
    } catch (error) {
        console.error(error);
        process.exit(1);
    } finally {
        await mongoose.connection.close();
    }
};

checkData();
