import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import Admin from "./admin/Admin";
const adminRoute =
  /\/admin(?:\/index\.html)?\/?$/.test(location.pathname) ||
  location.hash === "#/admin";
import "./styles.css";

if (!adminRoute) {
  history.scrollRestoration = "manual";
  const reloading = performance.getEntriesByType("navigation")[0]?.type === "reload";
  if (reloading && location.hash) {
    history.replaceState(history.state, "", location.pathname + location.search);
  }
  if (reloading || !location.hash) {
    const resetScroll = () => window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    resetScroll();
    requestAnimationFrame(resetScroll);
    window.addEventListener("pageshow", resetScroll, { once: true });
  }
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>{adminRoute ? <Admin /> : <App />}</React.StrictMode>,
);
