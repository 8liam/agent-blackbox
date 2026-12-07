import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/app.component";
import "./styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("missing #root");
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
