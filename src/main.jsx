import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import Admin from "./admin/Admin";
const adminRoute =
  /\/admin(?:\/index\.html)?\/?$/.test(location.pathname) ||
  location.hash === "#/admin";
import "./styles.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>{adminRoute ? <Admin /> : <App />}</React.StrictMode>,
);
