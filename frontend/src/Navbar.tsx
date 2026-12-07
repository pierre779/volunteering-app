import { Link, useNavigate } from "react-router-dom"
import { deleteCookie, setCookie } from "./SignIn";

export default function Navbar() {
    const navigate = useNavigate()

    function signOut() {
        deleteCookie("email");
        deleteCookie("password");
        deleteCookie("type");
        navigate("/signin")
    }
return (<nav>
            {/* Possibly turn these into components */}
            <Link to="/home/dashboard">
                <div className="nav-button">
                    <p>Dashboard</p>
                </div>
            </Link>
            <Link to="/home/org-dashboard">
                <div className="nav-button">
                    <p>Organization Dashboard</p>
                </div>
            </Link>
            <Link to="/home/opportunities">
                <div className="nav-button">
                    <p>Opportunities</p>
                </div>
            </Link>
            <Link to="/home/calendar">
                <div className="nav-button">
                    <p>Calendar</p>
                </div>
            </Link>
            <button onClick={signOut}>
                Log Out
            </button>
            
        </nav>);
}