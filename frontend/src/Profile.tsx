import { useParams } from "react-router-dom";

export default function Profile() {
    const params = useParams();
    return (
        <div>
            <h1>Profile Data</h1>
        </div>
    )
}