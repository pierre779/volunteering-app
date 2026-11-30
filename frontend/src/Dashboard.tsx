import { Link, useNavigate } from "react-router-dom";

export default function Dashboard() {
    const navigate = useNavigate();
    
    function isEmptyString(string: string) {
        return (string === "");
    }

    if (isEmptyString(document.cookie)) {
        navigate('/login');
    }
    const retrieveAllEvents = () => {

    }

  return (
    // We're returning a div here so that each FormField displays on its own line
    <div className="main-container">
      <div className="navbar">
        <nav>
          <Link to="/opportunities"></Link>
        </nav>
      </div>
      <div className="page-display">
        Testing
      </div>
    </div>
  );
}