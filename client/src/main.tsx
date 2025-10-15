import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { autoReloadOnVersionChange } from "./lib/version";

// Initialize app with version checking
(async () => {
  // Check for version updates and auto-reload if needed
  await autoReloadOnVersionChange();

  // Unregister any existing service workers to prevent caching issues
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then(registrations => {
      registrations.forEach(registration => {
        registration.unregister();
        console.log('Unregistered legacy service worker');
      });
    });
  }

  // Render the app after version check completes
  createRoot(document.getElementById("root")!).render(<App />);
})();
