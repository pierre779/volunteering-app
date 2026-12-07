// Custom Components
import TextFormField from './TextFormField'
import { useForm, type SubmitHandler } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom';
import './stylesheets/auth.css'


// This constant should hold the URL where we're sending the sign-up data
const apiURL = 'http://localhost:5000/api/v1/signup'
const userAuthURL='http://localhost:5000/api/v1/signin'

type FormFields = {
    firstName: string;
    lastName: string;
    email: string;
    pass: string;
    confirmPass: string;
};





// Sign-Up Panel
export default function SignUp() {
    const { register, handleSubmit, getValues, formState: {errors} } = useForm<FormFields>();
    const navigate = useNavigate();

    const sessionCheck = () => {
        if (!isEmptyString(document.cookie)) {
            console.log("check");
            const checkData = async ()=> {
                const checkJSON = {
                    "email": atob(getCookie("email")),
                    "password": atob(getCookie("password"))
                };

                // Send POST request and store response
                const request_result = await fetch(userAuthURL, {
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
                    const tst = await request_result.text()
                    if (tst == "Good") {
                        console.log("good");
                        navigate('/home/opportunities')
                        // Sends the user to the dashboard
                        // window.location.pathname += 'dashboard'
                    }
                } else {
                    if (request_result.status == 500) {
                        const text = await request_result.text();
                        console.log(text);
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

    console.log("the data")
    console.log(data);

     // TODO: Encrypt password & put the hash of the encrypted password into the JSON
    // Q: Should we encrypt everything or just the password?
    // The data is turned into a JSON object to be sent over to the back-end
    const signup_JSON = 
        {
            "first_name": data.firstName,
            "last_name": data.lastName,
            "email" : data.email,
            "password": data.pass
        }

    // Creates a function that sends a POST request to our back-end
     const sendData = async ()=> {

        // Send POST request and store response
        const request_result = await fetch(apiURL, {
            method: "POST",
            body: JSON.stringify(signup_JSON),
            headers: {
                // Tells back-end we're sending JSON data
                "Content-Type": "application/json" 
            }
        });

        // If successful response
        if (request_result.ok) {
            // Grab text from response
            const tst = await request_result.text()
            if (tst == "Good") {
                console.log("good");
                // DEBUG:
                console.log("good");

                // Remove previous session data (if any)
                deleteCookie("email");
                deleteCookie("password");
                deleteCookie("type");
                

                // Set session data to validated sign-in data
                setCookie("email", btoa(data.email), 1800); // The btoa function encrypts the data into base64, this is to prevent "cookie injection"
                setCookie("password", btoa(data.pass), 1800);
                setCookie("type", btoa("volun"), 1800);
                navigate('/home/opportunities')
            }
        } else {
            if (request_result.status == 500) {
                console.log(request_result);
            }

            console.log(request_result);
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
                <h1>Create your account</h1>
                <p className="auth-intro">
                    Sign up to apply for volunteering opportunities and keep track of the
                    events you've signed up for.
                </p>
            </header>

            {/* We use form here because it allows us a suite of functions that lets us collect the data easily */}
            {/* noValidate turns off the browser's own popups so react-hook-form's messages show instead */}
            <form className="auth-form" onSubmit={handleSubmit(testSubmit)} noValidate>

                {/* First and last name sit side by side (they stack on small screens) */}
                <div className="auth-form__row">
                    <div>
                        <TextFormField
                            {...register("firstName", {
                                required: "First name is required."
                            })}
                            label='First name'
                            placeholder='John'
                            autoComplete='given-name'
                            invalid={errors.firstName !== undefined}
                        />
                        {errors.firstName && <p className="error-message">{errors.firstName.message}</p>}
                    </div>

                    <div>
                        <TextFormField
                            {...register("lastName", {
                                required: "Last name is required."
                            })}
                            label='Last name'
                            placeholder='Doe'
                            autoComplete='family-name'
                            invalid={errors.lastName !== undefined}
                        />
                        {errors.lastName && <p className="error-message">{errors.lastName.message}</p>}
                    </div>
                </div>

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
                        autoComplete='new-password'
                        invalid={errors.pass !== undefined}
                    />
                    {errors.pass && <p className="error-message">{errors.pass.message}</p>}
                </div>

                <div>
                    <TextFormField
                        {...register("confirmPass", {
                            // A message here, so an empty field shows text instead of a blank error line
                            required: "Please confirm your password.",
                            validate: (value) => {
                                if (value != getValues("pass")) {
                                    return "Password fields don't match."
                                }
                                return true
                            }
                        })}
                        label='Confirm password'
                        sensitive={true}
                        autoComplete='new-password'
                        invalid={errors.confirmPass !== undefined}
                    />
                    {errors.confirmPass && <p className="error-message">{errors.confirmPass.message}</p>}
                </div>

                <button className="auth-button" type="submit">Create account</button>
            </form>

            <p className="auth-footer">
                Already have an account? <Link to="/signin">Sign in</Link>
            </p>
        </div>
    </main>
    )
}


function setCookie(name : string, value: any, maxAge: Number) {
    document.cookie = `${name}=${value}; Max-Age=${maxAge}; path='/`;
}

function deleteCookie(name : string) {
    setCookie(name, "", 0);
}

function getCookie(name: string) {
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

function isEmptyString(string: string) {
    return (string === "");
}
