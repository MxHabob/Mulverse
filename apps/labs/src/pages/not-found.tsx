import { Link } from "react-router-dom";
import { m } from "@/lib/paraglide/messages.js";
import { useLocale } from "@/lib/providers/locale-provider";

export default function NotFound() {
  useLocale();

  return (
    <div style={{ padding: 32 }}>
      <h1>404 — {m.lab_not_found()}</h1>
      <p>
        <Link to="/">{m.lab_return_home()}</Link>
      </p>
    </div>
  );
}
  