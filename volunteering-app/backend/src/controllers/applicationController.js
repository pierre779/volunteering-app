import database from "../config/database.js";

// Retrieve applications belonging to the currently signed-in user
export const getMyApplications = async (req, res) => {
    try {
        // Authentication must verify user ID
        const userId = req.user.userId;

        const [rows] = await database.query(
            `SELECT
                a.ApplicationID AS applicationId,
                a.date_submitted AS dateSubmitted,
                a.application_status AS applicationStatus,
                e.EventID AS id,
                e.event_title AS title,
                e.event_description AS description,
                e.location,
                e.start_time AS startTime,
                e.end_time AS endTime,
                o.organization_name AS organization,
                c.category_name AS category
            FROM Applications a
            JOIN Events e ON a.EventID = e.EventID
            JOIN Organizations o ON e.OrganizationID = o.OrganizationID
            JOIN Categories c ON e.CategoryID = c.CategoryID
            WHERE a.UserID = ?
            ORDER BY a.date_submitted DESC`,
            [userId]
        );

        res.status(200).json(rows);

    } catch (error) {
        console.error("Error retrieving applications:", error);

        res.status(500).json({
            message: "Couldn't load your applications."
        });
    }
};

// Retrieve applications belonging to the currently signed-in user
export const submitApplication = async (req, res) => {
    const userId = req.user.userId;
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
};