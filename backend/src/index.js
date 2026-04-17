import dotenv from "dotenv";
dotenv.config({ path: "./.env", override: true });

import mongoose from "mongoose";
import http from "http";
import { DB_NAME } from "./constants.js";
import app from "./app.js";
import connectDB from "./db/db.js";
import { redis } from "./db/redis.js";
import User from "./models/User.js";
import { initSocket } from "./utils/socket.js";

// app.get("/", (req, res) => {
//   res.send("Welcome to the Taskji API");
// });

connectDB()
  .then(async () => {
    // Auto-seed demo data in development if no users exist
    if (process.env.NODE_ENV === 'development') {
      try {
        const userCount = await User.countDocuments();
        if (userCount === 0) {
          console.log('🌱 Seeding demo data...');
          const { seedDemoUsers } = await import('./utils/seedDemoUsers.js');
          await seedDemoUsers();
        }
      } catch (error) {
        console.error('❌ Error seeding demo data:', error);
      }
    }

    const server = http.createServer(app);
    initSocket(server);

    server.listen(process.env.PORT || 8000, () => {
      console.log(`✅ Server & Socket.IO are running on port ${process.env.PORT || 8000}`);
    });
  })
  .catch((err) => {
    console.error("❌ Error connecting to the database:", err);
  });
