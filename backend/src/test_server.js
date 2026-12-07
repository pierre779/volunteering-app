import express from "express";
import database from "./config/database.js";
import cors from "cors"

const app = express();
app.use(express.json());


app.use(cors({
    origin: ['http://localhost:5173'],
}))

function isEmptyArray(array) {
    if (Array.isArray(array) && array.length === 0) {
        return true
    }
    return false
}

// Returns row of a user associated with a given email (if such user exists)
async function getUserFromEmail(email) {
    try {

       
        const [results] = await database.query( 
            "SELECT * FROM Users WHERE email = ?"
        , [email]);
        
        return results;

    } catch (error) {
        console.error(error);
    }
}

// Returns row of an event associated with a given ID (if such event exists)
async function getEventFromID(ID) {
    try {
        const [results] = await database.query(
            "SELECT * FROM Events WHERE EventID = ?"
        , [ID])

        return results;
    } catch (error) {
        console.error(error);
    }

    
}

async function getOrgFromUser(ID) {
    try {       
        const [org] = await database.query( 
            "SELECT UserID, organizations.organizationID, organization_name, organization_description, address, contact_email FROM organizationmembers JOIN organizations ON UserID = ? and organizationmembers.OrganizationID=organizations.OrganizationID"
        , [ID]);

        
        return org;

    } catch (error) {
        console.error(error);
    }
}

async function isUserInOrg(ID) {
    try {
        const [results] = await database.query(
            "SELECT * FROM organizationmembers WHERE UserID = ?"
        , [ID])

        
        return !(isEmptyArray(results));
    } catch (error) {
        console.error(error);
    }

    
}


app.get("/api/test-db", async (req, res) => {
    try {

        // Attempt Retrieving all Users
        const [results] = await database.query( 
            "SELECT * FROM Users"
        );
        
        res.json(results);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Database query failed"
        });
    }
});

app.get("/api/v1/events", async (req, res) => {

    res.setHeader("Content-Type", 'application/json');

    try {
        const [ results ] = await database.query(
            "SELECT * FROM Events"
        )

        console.log(results);
    } catch (error) {
        console.error(error);
    }
})


// Back-end will respond to a POST request at this address
app.post("/api/v1/signup", async (req, res) => {

    // Tells front-end we're returning plain-text
    res.setHeader("Content-Type", 'text/plain');

    try {
        // Grabs the account info
        const account_info = req.body;

        // Inserts account information into the database
        const [results] = await database.query( 
            "INSERT INTO Users (email, user_password, first_name, last_name, date_created) VALUES (?, ?, ?, ?, CURRENT_DATE())"
            // Replaces the question marks with account email & password
        , [account_info.email, account_info.password, account_info.first_name, account_info.last_name]);

        console.log(results)
        
        // Telling front-end that the account creation was successful
        res.write("Good");
        res.status(200);
        res.end();
        
    }
    catch (error) {
        console.error(error);

        res.setHeader("Content-Type", 'text/plain');

        // Sending the error message back to the front-end
        res.write(error.toString());
        res.status(500);
        res.end();
    }
})

// Back-end will respond to a POST request at this address
app.post("/api/v1/signin", async (req, res) => {

    // Tells front-end we're returning JSON
    res.setHeader("Content-Type", 'application/json');

    try {
        // Grabs the account info
        const account_info = req.body;

        // Tries to find row with matching data
        const [results] = await database.query( 
            "SELECT * FROM Users WHERE email = ?"
            // Replaces the question marks with account email
        , [account_info.email]);
        
        // Function checks if inputted array is empty
        const isEmpty = (array) => {
            return (Array.isArray(array) && array.length == 0);
        }

        console.log(results);
        
        console.log(account_info.password);

        const returnJSON = {
                    message: "error",
                    type: null
                }

        res.status(500);
        switch (true) {
            // If email isn't found in database
            case isEmpty(results):
                returnJSON.message = "Account doesn't exist.";
                break;
            // If password doesn't match email
            case account_info.password != results[0].user_password:
                returnJSON.message = "Incorrect password.";
                break;
            // If no issues with information
            default:
                res.status(200);
                returnJSON.message = "Good";
                const userInOrg = await isUserInOrg(results[0].userID) ;
                returnJSON.type = userInOrg ? "org" : "volun";
                break;
        }
        
        
        // Updating the front-end on whether or not log-in was successful
        res.json(returnJSON);
        res.end();
        
    }
    catch (error) {
        console.error(error);

        res.setHeader("Content-Type", 'text/plain');

        // Sending the error message back to the front-end
        res.write(error.toString());
        res.status(500);
        res.end();
    }
})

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

app.post("/api/v1/retriveEventApps", async (req, res) => {
    const userOBJ = await getUserFromEmail(req.body.email);

    const userID = userOBJ[0].UserID;

    const orgOBJ = await getOrgFromUser(userID);

    const [results] = await database.query(
            "SELECT * FROM events JOIN applications ON organizatin"
        , [orgOBJ.OrganizationID]);

    
    
})

// Retrieves all applications associated with a given user email 
app.post("/api/v1/retrieveApps", async (req, res) => {
    try {
        // DEBUG:
        console.log(req.body)

        // Uses the given user's email to fetch other info about the user
        const userOBJ = await getUserFromEmail(req.body.email);

        // DEBUG:
        console.log(userOBJ);

    
        const userID = userOBJ[0].UserID;
        
        // Retrieves all applications in applications table associated with the user's ID
        const [results] = await database.query(
            "SELECT * FROM Applications WHERE UserID = ?"
        , [userID]);
        
        // Maps the application data into an easy to work with object for the front-end
        const applicationOBJs =  results.map(async (application) => {
                const returnOBJ = {
                    applicationID: application.ApplicationID,
                    userID: userID,
                    eventOBJ: (await getEventFromID(application.EventID))[0],
                    application_status: application.application_status,
                    date_submitted: application.date_submitted
                };

                return returnOBJ
            }
        );

        // Send the JSON object back to the front-end
        res.setHeader("Content-Type", 'application/json');
        res.json(await Promise.all(applicationOBJs));
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: error.toString() });
    }
});

async function authenticateOrgMember(connection, email, password) {
    if (typeof email !== "string" || typeof password !== "string") {
        return { error: { status: 400, message: "Email and password are required." } };
    }

    const [users] = await connection.query(
        "SELECT UserID, user_password, first_name, last_name FROM Users WHERE email = ?",
        [email]
    );

    if (users.length === 0 || users[0].user_password !== password) {
        return { error: { status: 401, message: "Email or password is incorrect." } };
    }

    const userId = users[0].UserID;

    const [memberships] = await connection.query(
        `SELECT om.OrganizationID AS organizationId,
                o.organization_name AS name,
                o.organization_description AS description,
                o.address,
                o.contact_email AS contactEmail
           FROM OrganizationMembers om
           JOIN Organizations o ON o.OrganizationID = om.OrganizationID
          WHERE om.UserID = ?`,
        [userId]
    );

    if (memberships.length === 0) {
        return {
            error: {
                status: 403,
                message: "You are not a member of an organization.",
            },
        };
    }

    return {
        user: {
            id: userId,
            firstName: users[0].first_name,
            lastName: users[0].last_name,
            email,
        },
        organization: memberships[0],
    };
}

function parseEventPayload(body) {
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description =
        typeof body.description === "string" ? body.description.trim() : "";
    const location = typeof body.location === "string" ? body.location.trim() : "";
    const startTime = typeof body.startTime === "string" ? body.startTime : "";
    const endTime = typeof body.endTime === "string" ? body.endTime : "";
    const categoryId = Number(body.categoryId);
    const maxCapacityRaw = body.maxCapacity;
    const maxCapacity =
        maxCapacityRaw === null ||
        maxCapacityRaw === undefined ||
        maxCapacityRaw === ""
            ? null
            : Number(maxCapacityRaw);

    if (!title || !location || !startTime || !endTime) {
        return {
            error: "Title, location, start time, and end time are required.",
        };
    }

    if (!Number.isInteger(categoryId) || categoryId <= 0) {
        return { error: "A valid category is required." };
    }

    if (maxCapacity !== null && (!Number.isInteger(maxCapacity) || maxCapacity < 1)) {
        return { error: "Max capacity must be a positive whole number, or left blank." };
    }

    const start = new Date(startTime);
    const end = new Date(endTime);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        return { error: "Start and end times must be valid dates." };
    }

    if (end <= start) {
        return { error: "End time must be after start time." };
    }

    return {
        value: {
            title,
            description: description === "" ? null : description,
            location,
            startTime: start,
            endTime: end,
            categoryId,
            maxCapacity,
        },
    };
}

async function loadDashboard(connection, organizationId) {
    const [events] = await connection.query(
        `SELECT e.EventID AS id,
                e.event_title AS title,
                e.event_description AS description,
                e.location,
                e.start_time AS startTime,
                e.end_time AS endTime,
                e.max_capacity AS maxCapacity,
                e.current_capacity AS currentCapacity,
                e.CategoryID AS categoryId,
                c.category_name AS category
           FROM Events e
           JOIN Categories c ON c.CategoryID = e.CategoryID
          WHERE e.OrganizationID = ?
          ORDER BY e.start_time DESC`,
        [organizationId]
    );

    const [members] = await connection.query(
        `SELECT u.UserID AS id,
                u.email,
                u.first_name AS firstName,
                u.last_name AS lastName
           FROM OrganizationMembers om
           JOIN Users u ON u.UserID = om.UserID
          WHERE om.OrganizationID = ?
          ORDER BY u.first_name, u.last_name, u.email`,
        [organizationId]
    );

    const [categories] = await connection.query(
        `SELECT CategoryID AS id, category_name AS name
           FROM Categories
          ORDER BY category_name`
    );

    return { events, members, categories };
}

app.post("/api/v1/organization/dashboard", async (req, res) => {
    const { email, password } = req.body ?? {};
    const connection = await database.getConnection();

    try {
        const auth = await authenticateOrgMember(connection, email, password);
        if (auth.error) {
            return res.status(auth.error.status).json({ message: auth.error.message });
        }

        const dashboard = await loadDashboard(
            connection,
            auth.organization.organizationId
        );

        res.json({
            user: auth.user,
            organization: auth.organization,
            ...dashboard,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Could not load the organization dashboard." });
    } finally {
        connection.release();
    }
});

app.post("/api/v1/organization/events", async (req, res) => {
    const { email, password } = req.body ?? {};
    const parsed = parseEventPayload(req.body ?? {});
    if (parsed.error) {
        return res.status(400).json({ message: parsed.error });
    }

    const connection = await database.getConnection();

    try {
        await connection.beginTransaction();

        const auth = await authenticateOrgMember(connection, email, password);
        if (auth.error) {
            await connection.rollback();
            return res.status(auth.error.status).json({ message: auth.error.message });
        }

        const [result] = await connection.query(
            `INSERT INTO Events (
                OrganizationID, CategoryID, event_title, event_description,
                location, start_time, end_time, max_capacity
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                auth.organization.organizationId,
                parsed.value.categoryId,
                parsed.value.title,
                parsed.value.description,
                parsed.value.location,
                parsed.value.startTime,
                parsed.value.endTime,
                parsed.value.maxCapacity,
            ]
        );

        await connection.commit();
        res.status(201).json({ eventId: result.insertId, status: "created" });
    } catch (error) {
        console.error(error);
        await connection.rollback();
        res.status(500).json({ message: "Could not create the event." });
    } finally {
        connection.release();
    }
});

app.put("/api/v1/organization/events/:eventId", async (req, res) => {
    const eventId = Number(req.params.eventId);
    const { email, password } = req.body ?? {};
    const parsed = parseEventPayload(req.body ?? {});

    if (!Number.isInteger(eventId) || eventId <= 0) {
        return res.status(400).json({ message: "A valid event id is required." });
    }

    if (parsed.error) {
        return res.status(400).json({ message: parsed.error });
    }

    const connection = await database.getConnection();

    try {
        await connection.beginTransaction();

        const auth = await authenticateOrgMember(connection, email, password);
        if (auth.error) {
            await connection.rollback();
            return res.status(auth.error.status).json({ message: auth.error.message });
        }

        const [existing] = await connection.query(
            `SELECT EventID FROM Events
              WHERE EventID = ? AND OrganizationID = ?
              FOR UPDATE`,
            [eventId, auth.organization.organizationId]
        );

        if (existing.length === 0) {
            await connection.rollback();
            return res.status(404).json({ message: "Event not found for your organization." });
        }

        await connection.query(
            `UPDATE Events
                SET CategoryID = ?,
                    event_title = ?,
                    event_description = ?,
                    location = ?,
                    start_time = ?,
                    end_time = ?,
                    max_capacity = ?
              WHERE EventID = ?`,
            [
                parsed.value.categoryId,
                parsed.value.title,
                parsed.value.description,
                parsed.value.location,
                parsed.value.startTime,
                parsed.value.endTime,
                parsed.value.maxCapacity,
                eventId,
            ]
        );

        await connection.commit();
        res.json({ eventId, status: "updated" });
    } catch (error) {
        console.error(error);
        await connection.rollback();
        res.status(500).json({ message: "Could not update the event." });
    } finally {
        connection.release();
    }
});

app.delete("/api/v1/organization/events/:eventId", async (req, res) => {
    const eventId = Number(req.params.eventId);
    const { email, password } = req.body ?? {};

    if (!Number.isInteger(eventId) || eventId <= 0) {
        return res.status(400).json({ message: "A valid event id is required." });
    }

    const connection = await database.getConnection();

    try {
        await connection.beginTransaction();

        const auth = await authenticateOrgMember(connection, email, password);
        if (auth.error) {
            await connection.rollback();
            return res.status(auth.error.status).json({ message: auth.error.message });
        }

        const [existing] = await connection.query(
            `SELECT EventID FROM Events
              WHERE EventID = ? AND OrganizationID = ?
              FOR UPDATE`,
            [eventId, auth.organization.organizationId]
        );

        if (existing.length === 0) {
            await connection.rollback();
            return res.status(404).json({ message: "Event not found for your organization." });
        }

        const [applications] = await connection.query(
            "SELECT ApplicationID FROM Applications WHERE EventID = ?",
            [eventId]
        );
        const applicationIds = applications.map((row) => row.ApplicationID);

        if (applicationIds.length > 0) {
            const [conversations] = await connection.query(
                `SELECT ConversationID FROM Conversations
                  WHERE ApplicationID IN (?)`,
                [applicationIds]
            );
            const conversationIds = conversations.map((row) => row.ConversationID);

            if (conversationIds.length > 0) {
                await connection.query(
                    "DELETE FROM Messages WHERE ConversationID IN (?)",
                    [conversationIds]
                );
                await connection.query(
                    "DELETE FROM ConversationRecipients WHERE ConversationID IN (?)",
                    [conversationIds]
                );
                await connection.query(
                    "DELETE FROM Conversations WHERE ConversationID IN (?)",
                    [conversationIds]
                );
            }

            await connection.query(
                "DELETE FROM EventAttendance WHERE ApplicationID IN (?)",
                [applicationIds]
            );
            await connection.query(
                "DELETE FROM Applications WHERE ApplicationID IN (?)",
                [applicationIds]
            );
        }

        await connection.query("DELETE FROM Events WHERE EventID = ?", [eventId]);
        await connection.commit();
        res.json({ eventId, status: "deleted" });
    } catch (error) {
        console.error(error);
        await connection.rollback();
        res.status(500).json({ message: "Could not delete the event." });
    } finally {
        connection.release();
    }
});

app.post("/api/v1/organization/members", async (req, res) => {
    const { email, password, memberEmail } = req.body ?? {};
    const inviteEmail =
        typeof memberEmail === "string" ? memberEmail.trim().toLowerCase() : "";

    if (!inviteEmail) {
        return res.status(400).json({ message: "Member email is required." });
    }

    const connection = await database.getConnection();

    try {
        await connection.beginTransaction();

        const auth = await authenticateOrgMember(connection, email, password);
        if (auth.error) {
            await connection.rollback();
            return res.status(auth.error.status).json({ message: auth.error.message });
        }

        const [users] = await connection.query(
            "SELECT UserID, email FROM Users WHERE LOWER(email) = ?",
            [inviteEmail]
        );

        if (users.length === 0) {
            await connection.rollback();
            return res.status(404).json({
                message: "No account exists with that email. Ask them to sign up first.",
            });
        }

        const memberId = users[0].UserID;

        if (memberId === auth.user.id) {
            await connection.rollback();
            return res.status(409).json({ message: "You are already a member." });
        }

        const [existing] = await connection.query(
            "SELECT OrganizationID FROM OrganizationMembers WHERE UserID = ?",
            [memberId]
        );

        if (existing.length > 0) {
            await connection.rollback();
            const sameOrg = existing[0].OrganizationID === auth.organization.organizationId;
            return res.status(409).json({
                message: sameOrg
                    ? "That person is already a member of your organization."
                    : "That person already belongs to another organization.",
            });
        }

        await connection.query(
            "INSERT INTO OrganizationMembers (UserID, OrganizationID) VALUES (?, ?)",
            [memberId, auth.organization.organizationId]
        );

        await connection.commit();
        res.status(201).json({ userId: memberId, status: "added" });
    } catch (error) {
        console.error(error);
        await connection.rollback();
        res.status(500).json({ message: "Could not add the member." });
    } finally {
        connection.release();
    }
});

app.delete("/api/v1/organization/members/:userId", async (req, res) => {
    const memberId = Number(req.params.userId);
    const { email, password } = req.body ?? {};

    if (!Number.isInteger(memberId) || memberId <= 0) {
        return res.status(400).json({ message: "A valid member id is required." });
    }

    const connection = await database.getConnection();

    try {
        await connection.beginTransaction();

        const auth = await authenticateOrgMember(connection, email, password);
        if (auth.error) {
            await connection.rollback();
            return res.status(auth.error.status).json({ message: auth.error.message });
        }

        if (memberId === auth.user.id) {
            const [countRows] = await connection.query(
                "SELECT COUNT(*) AS total FROM OrganizationMembers WHERE OrganizationID = ?",
                [auth.organization.organizationId]
            );

            if (Number(countRows[0].total) <= 1) {
                await connection.rollback();
                return res.status(409).json({
                    message: "You are the only member. Add someone else before leaving.",
                });
            }
        }

        const [existing] = await connection.query(
            `SELECT UserID FROM OrganizationMembers
              WHERE UserID = ? AND OrganizationID = ?
              FOR UPDATE`,
            [memberId, auth.organization.organizationId]
        );

        if (existing.length === 0) {
            await connection.rollback();
            return res.status(404).json({ message: "Member not found in your organization." });
        }

        await connection.query(
            "DELETE FROM OrganizationMembers WHERE UserID = ? AND OrganizationID = ?",
            [memberId, auth.organization.organizationId]
        );

        await connection.commit();
        res.json({ userId: memberId, status: "removed" });
    } catch (error) {
        console.error(error);
        await connection.rollback();
        res.status(500).json({ message: "Could not remove the member." });
    } finally {
        connection.release();
    }
});

app.listen(5000, () => {
    console.log("Server running on port 5000");
});
