import "./config/env.js";
import express from "express";
import cors from "cors";

import authRoutes from "./routes/authRoutes.js";
import opportunityRoutes from "./routes/opportunityRoutes.js";
import applicationRoutes from "./routes/applicationRoutes.js";

const app = express();

app.use(cors({
    origin: "http://localhost:5173"
}));

app.use(express.json());

// Register API routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/opportunities", opportunityRoutes);
app.use("/api/v1/applications", applicationRoutes);

// Start server
app.listen(5000, () => {
    console.log("Express server running on port 5000");
});