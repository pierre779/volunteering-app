import { useNavigate, Outlet, Navigate} from "react-router-dom";
import {API_BASE, readSignedInCookie} from "./Opportunities";
import { getCookie } from "./SignIn";
import {type Application} from "./Dashboard";
import Navbar from "./Navbar";


// Fetches data of every opportunity the user has applied for
const retrieveAllApplications = async () => {

      // Stores current user email & the endpoint for the operation
      const email = atob(getCookie("email"));
      const apiURL = `${API_BASE}/retrieveApps`;

      // Send the user's email to the endpoint & stores the list of all of their applications into request_result
      const request_result = await fetch(apiURL, {
          method: "POST",
          body: JSON.stringify({"email":email}),
          headers: {
              // Tells back-end we're sending json data
              "Content-Type": "application/json" 
          }
      });

      // If successful response
      if (request_result.ok) {

          // Return the list of user's application
          const app_list = (await request_result.json()) satisfies Application[]
          return app_list;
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


    // Initialize the list of applications
    export let app_list = [];

    const retrieveAllEventApplications = async () => {

      // Stores current user email & the endpoint for the operation
      const email = atob(getCookie("email"));
      const apiURL = `${API_BASE}/retrieveApps`;

      // Send the user's email to the endpoint & stores the list of all of their applications into request_result
      const request_result = await fetch(apiURL, {
          method: "POST",
          body: JSON.stringify({"email":email}),
          headers: {
              // Tells back-end we're sending json data
              "Content-Type": "application/json" 
          }
      });

      // If successful response
      if (request_result.ok) {

          // Return the list of user's application
          const app_list = (await request_result.json()) satisfies Application[]
          return app_list;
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
  
export default function Home() {

        const email = atob(readSignedInCookie('email'))
        const password = atob(readSignedInCookie('password'))
        const type = atob(readSignedInCookie("type"))
        const signedIn = readSignedInCookie('email') !== null && readSignedInCookie('password') !== null // I'm not sure if this properly checks for empty session data
    
        console.log(email);
    
        // Initialize the list of applications
        
      
        const signInCheck = async () => {
          if (signedIn) {
            if (type == "org") {

            } else {
              app_list = await retrieveAllApplications();
            }
          } else {
            // Return screen asking user to sign in
          }
        }
        
        signInCheck();
    // Don't make it auto-redirect just make it show something else
    if (!signedIn) {
      return <Navigate to={"/signin"}></Navigate>
    }
    

    

  return (
    // We're returning a div here so that each FormField displays on its own line
    <div className="main-container">
      <div className="navbar">
        <Navbar />
      </div>
      <div className="page-display">
            <Outlet />
      </div>
    </div>
  );
}