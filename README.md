# Crunchyroll Browser Extension

This repository contains a browser extension for Firefox and Google Chrome which provides information about streaming patterns on Crunchyroll.

**This is an unofficial, fan made project and has no affiliation with Crunchyroll.**


## Aims of this repository

This project has two key aims:
- Improving JavaScript skills
- Improving understanding of web based services and applications


## Languages and key information

Languages: **HTML**, **CSS**, **JavaScript**  
Development environment: **VSCode**  
Key libraries: **Chart.js**  


## Security Notice

This extension uses your active browser session to authenticate requests to Crunchyroll's internal API. While installed and active, it effectively shares the same account access as a signed-in browser session on Crunchyroll. 

- **Local Processing Only:** All data fetching and analysis happen entirely locally within your browser. 
- **No Data Collection:** Your session cookies, access tokens, and watch history are never stored permanently or transmitted to any external servers by the extension.


## Installation

Because this extension is not yet published on the Chrome Web Store or Firefox Add-ons, you can load it locally using your browser's developer mode.

### Prerequisites
- Sign into your Crunchyroll account at [crunchyroll.com](https://crunchyroll.com) in the browser you plan to use.
- Download or clone this repository to your computer:
  ```bash
  git clone https://github.com/OliverJCox/Crunchyroll_Browser_Extension.git
  ```

### Google Chrome (and Chromium browsers: Edge, Brave, Opera)
1. Open your browser and navigate to `chrome://extensions/`.
2. Enable **Developer mode** using the toggle in the top-right corner.
3. Click **Load unpacked** in the top-left corner.
4. Select the Crunchyroll_Browser_Extension folder (the folder containing `manifest.json`).
5. Pin the **Crunchyroll Streaming Analyser** icon from your browser's extensions menu and click it to view your stats.

### Mozilla Firefox
1. Open Firefox and navigate to `about:debugging`.
2. Click **This Firefox** in the left-hand sidebar.
3. Click **Load Temporary Add-on...**.
4. Open the root folder of this repository and select the `manifest.json` file.
5. Click the **Crunchyroll Streaming Analyser** icon in your toolbar to launch the dashboard.

*(Note: Firefox removes temporary add-ons when the browser closes, so you will need to repeat steps 1–4 if you restart Firefox).*


## System Architecture

This extension uses a **stateless, client-side pipeline**. No data is saved between sessions, and all processing happens locally in the browser:

1. **Authenticated Fetch:** Uses the browser's active Crunchyroll session to request raw watch history JSON from Crunchyroll's internal API.
2. **Data Cleaning:** Filters out unnecessary metadata and calculates metrics like total watch time and episode counts.
3. **UI Rendering:** Updates the popup HTML and generates visual charts using Chart.js.

As Crunchyroll does not have a public API, the system will work by having the user sign in to their account on a browser, giving that browser session access to Crunchyroll's internal API via the users active account. Allowing the data to be accessed.

```mermaid
flowchart LR
    A[User clicks extension icon] --> B[popup.js triggers fetchWatchHistory]
    B --> C[api.js sends POST to /auth/v1/token]
    C -- Browser attaches etp_rt cookie --> D{Valid Crunchyroll session?}
    D -- No --> E[Show 'Please log in' error in UI]
    D -- Yes --> F[Receive Bearer access_token & account_id]
    F --> G[api.js sends GET to /watch-history with Bearer token]
    G --> H[Receive raw watch history JSON]
    H --> I[analyser.js filters metadata & calculates stats]
    I --> J[popup.js updates HTML DOM & renders Chart.js visuals]
```


## Functionality

The extension should present the following analyses of the streaming history:
- Total number of hours watched
- Most watched genre
- Sub vs dub percentage (Pie chart)
- Total number of episodes watched
- Top 5 most watched shows by episodes watched (Graph)
- Last episode watched
- Number of unique shows watched

It should have the following filters:
- Date
- Day of week
- Genre


## Repository Structure

```text
|-- manifest.json       # Extension manifest (Manifest V3)
|-- assets/icons/       # Extension toolbar and icons
|-- lib/                # Third-party libraries (Chart.js)
|-- src/
    |-- popup/          # Extension popup UI (HTML, CSS, DOM logic)
    |-- utils/          # API fetching and data-cleaning/analysis modules
```


## Known limitations

- Browser extension requires user to log in to their Crunchyroll account on that browser so there is an active session cookie before any of the data can be accessed
- No compatibility with Google Chrome on Android due to extensions not being supported
- No compatibility with IOS due to operating system and app store policy restrictions
- Extension doesn't dynamically update if you watch shows with it open, has to be closed and re-opened


