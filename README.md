# ResQNet — Emergency Response Platform

ResQNet is an AI-powered emergency management platform designed for rapid incident reporting, SOS triggering, and real-time tracking. It integrates with ServiceNow ITSM to bridge the gap between citizens and emergency responders.

## Features

-   **SOS Triggering**: One-tap emergency alert with GPS location detection.
-   **ServiceNow Integration**: Direct incident creation and tracking via ServiceNow Table APIs.
-   **Live Alerts**: Categorized feed of active emergencies (Floods, Fires, Medical, etc.).
-   **Incident Tracking**: Real-time status updates and response timelines for reported cases.
-   **AI Classification**: (Simulation) Automated severity and department assignment.

## Project Structure

-   `index.html`: Main application interface (UI/UX).
-   `servicenow-api.js`: JavaScript utility for interacting with the ServiceNow REST API.

## Getting Started

1.  **Configure ServiceNow**:
    -   Open `servicenow-api.js`.
    -   Update `INSTANCE`, `USERNAME`, and `PASSWORD` with your ServiceNow credentials.
    -   Ensure your ServiceNow instance has CORS rules configured for your hosting domain.
2.  **Run the Application**:
    -   Simply open `index.html` in any modern web browser.
3.  **Demo Mode**:
    -   If ServiceNow credentials are not provided or the API is unreachable, the platform will automatically fall back to demo mode with simulated data.

## Technologies Used

-   **Frontend**: HTML5, CSS3 (Modern Flexbox/Grid), Vanilla JavaScript.
-   **Fonts**: Space Grotesk, JetBrains Mono.
-   **Integrations**: ServiceNow REST Table API.

---
*ResQNet — Reimagining Emergency Response*
