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
            "SELECT * FROM users WHERE email = ?"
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
            "SELECT * FROM events WHERE EventID = ?"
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
            "SELECT * FROM events"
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
            "SELECT * FROM users WHERE email = ?"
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
            "SELECT * FROM applications WHERE UserID = ?"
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

app.listen(5000, () => {
    console.log("Server running on port 5000");
});
