import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "@/src/App";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element #root not found");
}

// A deploy replaces the page files, so a tab opened before it can no longer load them.
// Reload to get the new version, at most once every 10 seconds in case a file is really broken.
window.addEventListener("vite:preloadError", () => {
  const key = "reloaded-after-deploy";
  if (Date.now() - Number(sessionStorage.getItem(key)) < 10_000) return;
  sessionStorage.setItem(key, String(Date.now()));
  window.location.reload();
});

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
