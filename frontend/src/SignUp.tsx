// Custom Components
import TextFormField from './TextFormField'
import { useForm, type SubmitHandler } from 'react-hook-form'


// This constant should hold the URL where we're sending the sign-up data
const apiURL = 'http://localhost:5000/api/v1/signup'

type FormFields = {
    firstName: string;
    lastName: string;
    email: string;
    pass: string;
    confirmPass: string;
};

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
                // Sends the user to the dashboard
                // window.location.pathname += 'dashboard'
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

// TODO: Allow to user to go from this page directly to the sign-in page (Likely through a link)
// Sign-Up Panel
export default function SignUp() {
    const { register, handleSubmit, getValues, formState: {errors} } = useForm<FormFields>();
    // console.log(register("firstName"))
    return (
    <>
        <div className="main-cont">
            <div className="form-cont">
                {/* We use form here because it allows us a suite of functions that lets us collect the data easily */}
                <form onSubmit={handleSubmit(testSubmit)}>
                    <TextFormField 
                        {...register("firstName", {
                            required: "First Name is required."
                        })}
                        label='First Name' 
                        placeholder='John'
                    />
                    {errors.firstName && <p className="error-message">{errors.firstName.message}</p>} 
                    
                    <TextFormField  
                        {...register("lastName", {
                            required: "Last Name is required."
                        })}                   
                        label='Last Name' 
                        placeholder='Doe' 
                    />
                    {errors.lastName && <p className="error-message">{errors.lastName.message}</p>}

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

                    <TextFormField  
                        {...register("confirmPass", {
                            required: true,
                            validate: (value) => {
                                console.log(getValues("pass"))
                                if (value != getValues("pass")) {
                                    return "Password fields don't match"
                                }
                                return true
                            }
                        })}                                              
                        label='Confirm Password' 
                    />
                    {errors.confirmPass && <p className="error-message">{errors.confirmPass.message}</p>}

                    <button type="submit">Create Account</button>
                </form>
                
            </div>
        </div>
    </>
    ) 
}




