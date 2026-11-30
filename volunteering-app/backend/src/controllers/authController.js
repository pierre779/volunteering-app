export const signup = async (req, res) => {
    try {
        const { email, password, first_name, last_name } = req.body;

        // Validate information
        // Hash password
        // Insert user into database

        res.status(201).json({
            message: "Account created successfully."
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Could not create account."
        });
    }
};