import { useNavigate, Link, Route, Routes, Outlet} from "react-router-dom";
import Opportunities from "./Opportunities";
import Dashboard from "./Dashboard";
import Navbar from "./Navbar";

export default function Home() {
    const navigate = useNavigate();
    
    function isEmptyString(string: string) {
        return (string === "");
    }

    const retrieveAllEvents = () => {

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