import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div style={{ padding: 32 }}>
      <h1>404 — Page Not Found</h1>
      <p>
        <Link to="/">Return to Home</Link>
      </p>
    </div>
  );
}
  