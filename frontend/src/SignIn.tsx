// Custom Components
import TextFormField from './TextFormField'
import { useForm, type SubmitHandler } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom';
import './stylesheets/auth.css'


// This constant should hold the URL where we're sending the sign-up data
const apiURL = 'http://localhost:5000/api/v1/signin'

type FormFields = {
    email: string;
    pass: string;
};


// Sign-In Panel
export default function SignIn() {
    // Initializing utility functions
    const { register, handleSubmit, formState: {errors} } = useForm<FormFields>(); // Useful form functions
    const navigate = useNavigate(); // Used to take user to different pages
    // DEBUG:
    console.log(document.cookie);

    // Checks to see if user already has valid session data
    const sessionCheck = () => {
        // If session data is present:
        if (!isEmptyString(document.cookie)) {
            // DEBUG:
            console.log("check");

            // Function sends session data to back-end for validation
            const checkData = async ()=> {
                // Compile session data into JSON file
                const checkJSON = {
                    "email": atob(getCookie("email")),
                    "password": atob(getCookie("password"))
                };

                // Send data to back-end and store response
                const request_result = await fetch(apiURL, {
                    method: "POST",
                    body: JSON.stringify(checkJSON),
                    headers: {
                        // Tells back-end we're sending JSON data
                        "Content-Type": "application/json" 
                    }
                });

                // If successful response
                if (request_result.ok) {
                    // Grab text from response
                    const tst = await request_result.json()
                    
                    // If the validation was successful
                    if (tst.message == "Good") {
                        // DEBUG:
                        console.log("good");

                        // Send user to dashboard
                        navigate('/home/opportunities')
                    }
                } else {
                    // Log the error in console
                    // If we have time we should probably handle this more elegantly for better UX
                    if (request_result.status == 500) {
                        const text = await request_result.json();
                        console.log(text.message);
                    }
                }
            return request_result;
        }

        checkData();
        }

        
    }
    sessionCheck();
    

    // This function runs when the "Submit" button is pressed
    const testSubmit: SubmitHandler<FormFields> = (data) => {
            // DEBUG
            console.log("the data")
            console.log(data);

            // TODO: Encrypt password & put the hash of the encrypted password into the JSON
            // Q: Should we encrypt everything or just the password?
            // The data is turned into a JSON object to be sent over to the back-end
            const signin_JSON = 
                {
                    "email" : data.email,
                    "password": data.pass
                }

            // This function handles sending data to the back-end for validation & what happens depending on the response
            const sendData = async ()=> {

                // Sends sign-in data to the back-end and stores response
                const request_result = await fetch(apiURL, {
                    method: "POST",
                    body: JSON.stringify(signin_JSON),
                    headers: {
                        // Tells back-end we're sending JSON data
                        "Content-Type": "application/json" 
                    }
                });

                // If successful response
                if (request_result.ok) {
                    // Grab text from response
                    const tst = await request_result.json()

                    // If the validation was successful
                    if (tst.message == "Good") {
                        // DEBUG:
                        console.log("good");
                        const type = tst.type;

                        // Remove previous session data (if any)
                        deleteCookie("email");
                        deleteCookie("password");
                        deleteCookie("type");
                        

                        // Set session data to validated sign-in data
                        setCookie("email", btoa(data.email), 1800); // The btoa function encrypts the data into base64, this is to prevent "cookie injection"
                        setCookie("password", btoa(data.pass), 1800);
                        setCookie("type", btoa(type), 1800);
                        
                        console.log(document.cookie);
                        // Redirect user to the opportunities dashboard
                        navigate('/home/opportunities')
                    }
                } else {
                    // Log the error in console
                    // If we have time we should probably handle this more elegantly for better UX
                    if (request_result.status == 500) {
                        const text = await request_result.text();
                        console.log(text);
                    }
                }
                return request_result;
            }
            
            
            // Runs the function
            sendData();
        
        };

    return (
    <main className="auth-page">
        <div className="auth-card">
            <header className="auth-header">
                <p className="auth-eyebrow">Volunteer</p>
                <h1>Welcome back</h1>
                <p className="auth-intro">
                    Sign in to apply for opportunities and see the events you've signed up for.
                </p>
            </header>

            {/* We use form here because it allows us a suite of functions that lets us collect the data easily */}
            {/* noValidate turns off the browser's own popups so react-hook-form's messages show instead */}
            <form className="auth-form" onSubmit={handleSubmit(testSubmit)} noValidate>
                <div>
                    <TextFormField
                        {...register("email", {
                            required: "Email is required.",
                            pattern: {
                                value: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
                                message: "Please enter a valid email."
                            },
                        })}
                        label='Email'
                        placeholder='example@gmail.com'
                        autoComplete='email'
                        invalid={errors.email !== undefined}
                    />
                    {errors.email && <p className="error-message">{errors.email.message}</p>}
                </div>

                {/* TODO: Add ability to toggle password visibility */}
                <div>
                    <TextFormField
                        {...register("pass", {
                            required: "Password is required."
                        })}
                        label='Password'
                        sensitive={true}
                        autoComplete='current-password'
                        invalid={errors.pass !== undefined}
                    />
                    {errors.pass && <p className="error-message">{errors.pass.message}</p>}
                </div>

                <button className="auth-button" type="submit">Log in</button>
            </form>

            <p className="auth-footer">
                Don't have an account? <Link to="/">Create one</Link>
            </p>
        </div>
    </main>
    )
}


// Sets cookie data
export function setCookie(name : string, value: any, maxAge: Number) {
    document.cookie = `${name}=${value}; Max-Age=${maxAge}; path='/`;
}

// Deletes cookie data
export function deleteCookie(name : string) {
    setCookie(name, "", 0);
}

// Fetches cookie data
export function getCookie(name: string) {
    const decodedCookie = decodeURIComponent(document.cookie);
    const splitCookie = decodedCookie.split("; ");
    let result = "null";

    splitCookie.forEach((pair) => {
        if (pair.indexOf(name) == 0) {
            result = pair.substring(name.length + 1);
        }
    })

    return result;
}
// Returns true if string is empty
export function isEmptyString(string: string) {
    return (string === "");
}
