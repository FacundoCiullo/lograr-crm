import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./database/firebase";
import { testFirestoreDirect } from "./services/firestorePing";
import App from "./App.jsx";
import "./index.css";

window.testFirestoreDirect = testFirestoreDirect;

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
