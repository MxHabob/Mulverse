import * as React from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { App } from "@/app";
import { BrowserRouter } from "react-router-dom";

createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
