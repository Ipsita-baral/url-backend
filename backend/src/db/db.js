// ✅ This is correct

import mongoose from "mongoose";
import { DB_NAME } from "../constants.js";

const connectDB = async () => {
  try {
    let uri = process.env.MONGODB_URI;
    
    if (!uri) {
      throw new Error("MONGODB_URI is not defined in your environment variables. Please check your .env file.");
    }
    
    // Insert DB_NAME before query string if URI contains one
    const queryIndex = uri.indexOf('?');
    if (queryIndex !== -1) {
      const base = uri.substring(0, queryIndex);
      const query = uri.substring(queryIndex);
      uri = `${base}/${DB_NAME}${query}`;
    } else {
      uri = `${uri}/${DB_NAME}`;
    }

    const connection = await mongoose.connect(uri);

    console.log("✅ Connected to MongoDB:", connection.connection.name);
  } catch (err) {
    console.error("❌ MongoDB connection error:", err.message);
    process.exit(1);
  }
};

export default connectDB;
