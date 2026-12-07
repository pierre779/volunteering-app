// Custom Components
import TextFormField from './TextFormField'
import { useForm, type SubmitHandler } from 'react-hook-form'
import { useNavigate } from 'react-router-dom';


// This constant should hold the URL where we're sending the sign-up data
const apiURL = 'http://localhost:5000/api/v1/signin'

type FormFields = {
    email: string;
    pass: string;
};


// TODO: Allow to user to go from this page directly to the sign-in page (Likely through a link)
// Sign-Up Panel
export default function SignIn() {
    const { register, handleSubmit, formState: {errors} } = useForm<FormFields>();
    const navigate = useNavigate();
    deleteCookie("firstName");
    console.log(document.cookie);

    const sessionCheck = () => {
        if (!isEmptyString(document.cookie)) {
            console.log("check");
            const checkData = async ()=> {
                const checkJSON = {
                    "email": atob(getCookie("email")),
                    "password": atob(getCookie("password"))
                };

                // Send POST request and store response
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
                    const tst = await request_result.text()
                    if (tst == "Good") {
                        console.log("good");
                        navigate('/opportunities')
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
            const signin_JSON = 
                {
                    "email" : data.email,
                    "password": data.pass
                }

            // Creates a function that sends a POST request to our back-end
            const sendData = async ()=> {

                // Send POST request and store response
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
                    const tst = await request_result.text()
                    if (tst == "Good") {
                        console.log("good");
                        deleteCookie("email");
                        deleteCookie("password");
                        setCookie("email", btoa(data.email), 1800);
                        setCookie("password", btoa(data.pass), 1800);
                        navigate('/opportunities')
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
            
            
            // Runs the function
            sendData();
        
        };
    // console.log(register("firstName"))
    return (
    <>
        <div className="main-cont">
            <div className="form-cont">
                {/* We use form here because it allows us a suite of functions that lets us collect the data easily */}
                <form onSubmit={handleSubmit(testSubmit)}>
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
                    />
                    {errors.email && <p className="error-message">{errors.email.message}</p>}

                    {/* TODO: Add ability to toggle password visibility */}
                    <TextFormField 
                        {...register("pass", {
                            required: "Password is required."
                        })}                            
                        label='Password' 
                        sensitive={true} 
                    />
                    {errors.pass && <p className="error-message">{errors.pass.message}</p>}
                    <button type="submit">Log in</button>
                </form>
                
            </div>
        </div>
    </>
    ) 
}

export function setCookie(name : string, value: any, maxAge: Number) {
    document.cookie = `${name}=${value}; Max-Age=${maxAge}; path='/`;
}

export function deleteCookie(name : string) {
    setCookie(name, "", -1);
}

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

function isEmptyString(string: string) {
    return (string === "");
}









