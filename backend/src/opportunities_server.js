import express from "express";
import cors from "cors";
import database from "./config/database.js";

const PORT = 5001;
const FRONTEND_ORIGIN = "http://localhost:5173";

const app = express();
app.use(express.json());
app.use(cors({ origin: [FRONTEND_ORIGIN] }));

app.get("/api/v1/opportunities", async (req, res) => {
    try {
        const [rows] = await database.query(
            `SELECT e.EventID AS id,
                    e.event_title AS title,
                    e.event_description AS description,
                    e.location,
                    e.start_time AS startTime,
                    e.end_time AS endTime,
                    e.max_capacity AS maxCapacity,
                    e.current_capacity AS currentCapacity,
                    o.organization_name AS organization,
                    c.category_name AS category
               FROM Events e
               JOIN Organizations o ON o.OrganizationID = e.OrganizationID
               JOIN Categories c ON c.CategoryID = e.CategoryID
              WHERE e.end_time >= NOW()
              ORDER BY e.start_time`
        );

        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Could not load opportunities." });
    }
});

app.post("/api/v1/applications", async (req, res) => {
    const { email, password, eventId } = req.body ?? {};
    const opportunityId = Number(eventId);

    if (
        typeof email !== "string" ||
        typeof password !== "string" ||
        !Number.isInteger(opportunityId) ||
        opportunityId <= 0
    ) {
        return res
            .status(400)
            .json({ message: "Email, password and a valid opportunity are required." });
    }

    const connection = await database.getConnection();

    try {
        await connection.beginTransaction();

        const [users] = await connection.query(
            "SELECT UserID, user_password FROM Users WHERE email = ?",
            [email]
        );

        if (users.length === 0 || users[0].user_password !== password) {
            await connection.rollback();
            return res.status(401).json({ message: "Email or password is incorrect." });
        }

        const userId = users[0].UserID;

        const [events] = await connection.query(
            `SELECT EventID, max_capacity AS maxCapacity, current_capacity AS currentCapacity
               FROM Events
              WHERE EventID = ? AND end_time >= NOW()
              FOR UPDATE`,
            [opportunityId]
        );

        if (events.length === 0) {
            await connection.rollback();
            return res.status(404).json({ message: "This opportunity is no longer available." });
        }

        const event = events[0];

        if (event.maxCapacity !== null && event.currentCapacity >= event.maxCapacity) {
            await connection.rollback();
            return res.status(409).json({ message: "This opportunity is full." });
        }

        const [existing] = await connection.query(
            "SELECT ApplicationID FROM Applications WHERE EventID = ? AND UserID = ?",
            [opportunityId, userId]
        );

        if (existing.length > 0) {
            await connection.rollback();
            return res.status(409).json({ message: "You have already applied to this opportunity." });
        }

        await connection.query("INSERT IGNORE INTO VolunteerProfiles (UserID) VALUES (?)", [userId]);

        const [result] = await connection.query(
            "INSERT INTO Applications (EventID, UserID) VALUES (?, ?)",
            [opportunityId, userId]
        );

        await connection.commit();

        res.status(201).json({ applicationId: result.insertId, status: "submitted" });
    } catch (error) {
        console.error(error);
        await connection.rollback();
        res.status(500).json({ message: "Could not submit your application. Please try again." });
    } finally {
        connection.release();
    }
});

app.listen(PORT, () => {
    console.log(`Opportunities server running on port ${PORT}`);
});
