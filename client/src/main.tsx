import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { autoReloadOnVersionChange } from "./lib/version";

// Check for version updates and auto-reload if needed
autoReloadOnVersionChange();

// Unregister any existing service workers to prevent caching issues
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(registrations => {
    registrations.forEach(registration => {
      registration.unregister();
      console.log('Unregistered legacy service worker');
    });
  });
}

createRoot(document.getElementById("root")!).render(<App />);
