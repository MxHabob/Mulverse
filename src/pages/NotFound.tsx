import * as React from "react";
import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div style={{ padding: 32 }}>
      <h1>404 — الصفحة غير موجودة</h1>
      <p>
        <Link to="/">العودة إلى الصفحة الرئيسية</Link>
      </p>
    </div>
  );
}
