import express from "express";
import cors from "cors";
import connectDB from "./config/db.js";
import {redirectUrl} from "./controllers/urlController.js";
import urlRoutes from "./routes/urlRoutes.js";
import dotenv from "dotenv";
dotenv.config();


const app = express();

app.use(cors());
app.use(express.json());

// DB Connection
connectDB();

// API endpoint Routes
app.use("/api/url", urlRoutes);

// Redirect Route (IMPORTANT)
app.get("/:code", redirectUrl);

const PORT = 8000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
