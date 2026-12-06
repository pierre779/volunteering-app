import database from "../config/database.js";

// Retrieve upcoming events, including organization names & categories
export const getOpportunities = async (req, res) => {
    try {
        const [rows] = await database.query(
            `SELECT
                e.EventID AS id,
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
            ORDER BY e.start_time;`
        );

        res.status(200).json(rows);
    } catch (error) {
        console.error("Error retrieving opportunities:", error);
        res.status(500).json({
            message: "Couldn't load opportunities!"
        });
    }
};

