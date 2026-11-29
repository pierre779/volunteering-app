import express from "express";
import database from "./config/database.js";
import cors from "cors"

const app = express();
app.use(express.json());


app.use(cors({
    origin: ['http://localhost:5173'],
}))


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
        res.write(error);
        res.status(500);
        res.end();
    }
})

// Back-end will respond to a POST request at this address
app.post("/api/v1/signin", async (req, res) => {

    // Tells front-end we're returning plain-text
    res.setHeader("Content-Type", 'text/plain');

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

        res.status(500);
        switch (true) {
            // If email isn't found in database
            case isEmpty(results):
                res.write("Account doesn't exist.");
                break;
            // If password doesn't match email
            case account_info.password != results[0].user_password:
                res.write("Incorrect password.")
                break;
            // If no issues with information
            default:
                res.status(200);
                res.write("Good")
                break;
        }
        
        
        // Telling front-end that the account creation was successful
        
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

app.listen(5000, () => {
    console.log("Server running on port 5000");
});
