import "./config/env.js";
import dotenv from "dotenv";
dotenv.config({
    path: "../../.env"
});

import express from "express";
import cors from "cors";
import authRoutes from "../src/routes/authRoutes.js";
import db from "../src/config/database.js";

const app = express();
app.use(cors({
    origin: "http://localhost:5173"
}));
app.use(express.json()); // parses incoming .json so express can access the information sent from React


// Authentication endpoints
app.use("/api/v1", authRoutes); // URL routes


// Test Database connection
app.get("/api/v1/test-db", async (req, res) => {
    try {
        const [rows] = await db.query("SELECT * FROM Users");

        res.json(rows);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Database connection failed."
        });
    }
});


const PORT = 5000;
app.listen(PORT, () => {
    console.log(`Express server running on port ${PORT}`);
});
