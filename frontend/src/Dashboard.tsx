import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { type Opportunity, API_BASE,  } from "./Opportunities";
import { app_list } from "./Home";
import { getCookie } from "./SignIn";


export type Application = {
      applicationID: Number;
      userID: Number;
      eventOBJ: any; // Fix Opportunity object
      application_status: string;
      date_submitted: string;
  }

 
console.log(app_list);

export default function Dashboard() {
    
    const navigate = useNavigate();
    
    
    function isEmptyString(string: string) {
        return (string === "");
    }

    if (isEmptyString(document.cookie)) {
        navigate('/signin');
    }
    
   
    

  return (
    <div className="main-container">
      <h1>Applications</h1>
      <div className="applications">
        {app_list.map((app : Application, index: Number) =>( 
         <div>
          <h2>{app.eventOBJ.event_title}</h2>
            <p>app_id: {app.applicationID.toString()}</p>
            <p>user_id: {app.userID.toString()}</p> 
            <p>event_obj: {app.eventOBJ.toString()}</p>
            <p>application_status: {app.application_status}</p>
            <p>date_submitted: {app.date_submitted}</p>
          </div>
          ))
        }
      </div>
    </div>
  );
}