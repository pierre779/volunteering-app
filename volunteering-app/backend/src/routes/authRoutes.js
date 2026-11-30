// registration-login endpoints
import express from "express";
import db from "../config/database.js";
//import bcrypt from "bcryptjs";

const router = express.Router();

// REGISTERING
router.post("/signup", async (req, res) => {
    try {
        const { first_name, last_name, email, password } = req.body;

        // Basic validation
        if (!first_name || !last_name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required."
            });
        }

        //const hashPassword = await bcrypt.hash(password, 12); // we could hash a password before storing in db

        // inserting a user into database
        const [result] = await db.execute(
            `INSERT INTO Users
             (first_name, last_name, email, user_password)
             VALUES (?, ?, ?, ?)`,
            [first_name, last_name, email, password]
        );

        res.status(201).json({
            success: true,
            message: "Account created!",
            userID: result.insertId
        });

    } catch (error) {
        console.error(error);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "An account with this email already exists."
            });
        }

        res.status(500).json({
            message: "Registration failed."
        });
    }
});

// SIGN IN
router.post("/signin", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required."
            });
        }

        // Find user by email
        const [rows] = await db.execute(
            `SELECT UserID, email, user_password, first_name, last_name
             FROM Users
             WHERE email = ?
             LIMIT 1`,
            [email]
        );

        if (rows.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const user = rows[0];

        // how to compare input password with the hashed password
        // const passwordMatches = await bcrypt.compare(
        //     password,
        //     user.user_password
        // );
        // if (!passwordMatches) {
        //     return res.status(401).json({
        //         message: "Invalid email or password."
        //     });
        // }

        if (password != user.user_password) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        res.json({
            success: true,
            message: "Login successful!",
            userID: user.UserID,
            first_name: user.first_name
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Login failed."
        });
    }
});

export default router;