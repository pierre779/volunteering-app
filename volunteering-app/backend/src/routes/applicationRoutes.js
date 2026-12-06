import express from "express";
import {
    getMyApplications,
    submitApplication
} from "../controllers/applicationController.js";
//import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Retrieve the signed-in user's applications
router.get("/me", getMyApplications);

// Application submission will go here once migrated
router.post("/", submitApplication);

export default router;