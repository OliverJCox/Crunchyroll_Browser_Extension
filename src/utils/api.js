/* Makes request with user session cookie attached to Crunchyroll internal API auth/v1/token 
for bearer access token. If successful sends request to get history using bearer access token.*/
 
const AUTH_URL = 'https://www.crunchyroll.com/auth/v1/token';
const CONTENT_URL = 'https://www.crunchyroll.com/content/v2';

// Public Basic Auth header used by Crunchyroll's web client
const WEB_CLIENT_AUTH = 'Basic bm9haWhkZXZtXzZpeWcwYThsMHE6';

async function getAuthSession() {

    const response = await fetch(AUTH_URL, {
        method: 'POST',
        credentials: 'include', // Attaches your active etp_rt login cookie
        headers: {
            'Authorization': WEB_CLIENT_AUTH,
            /* OAuth 2.0 requires this format for the request body - Means key=value is expected
            for the body */
            'Content-Type': 'application/x-www-form-urlencoded', 
            'ETP-Anonymous-ID': crypto.randomUUID()
        },
        /* URLSearchParams puts the grant type with the cookie - refresh token grant type -
        into a key=value format as required by the Content-Type */
        body: new URLSearchParams({
            device_id: crypto.randomUUID(),
            device_type: 'Firefox on Windows',
            grant_type: 'etp_rt_cookie'
        })
    });

    if (!response.ok) {
        throw new Error(`Auth failed (${response.status}). Make sure you are signed into Crunchyroll.`);
    }

    const data = await response.json();
    return {
        accessToken: data.access_token,
        accountId: data.account_id
    };
}


// Helper to pause execution between requests to avoid rate limiting
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Fetches watch history in batches up to maxItems (default 1000)
export async function fetchWatchHistory(maxItems = 1000) {

    // Makes sure bearer access token is in possession before proceeding
    const { accessToken, accountId } = await getAuthSession();

    const allHistory = [];
    const pageSize = 100;
    let page = 1;

    // Loops through pages until maxItems is reached or no history remains
    while (allHistory.length < maxItems) {

        // Builds the watch history endpoint URL with account ID, pagination, and locale
        const url = `${CONTENT_URL}/${accountId}/watch-history?page_size=${pageSize}&page=${page}&locale=en-GB`;
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                // Authorises using bearer access token and expects JSON in return
                'Authorization': `Bearer ${accessToken}`,
                'Accept': 'application/json'
            }
        });

        // Check if the HTTP status code indicates an error
        if (!response.ok) {
            // If we already collected earlier pages, return what we have instead of crashing
            if (allHistory.length > 0) break;
            throw new Error(`History fetch failed (${response.status})`);
        }

        // Reads the body response stream from the request and parses it from JSON to a JS object
        const json = await response.json();
        const items = json.data || [];

        // Stop looping if Crunchyroll returns no more items
        if (items.length === 0) break;

        allHistory.push(...items);
        console.log("Length:", allHistory.length)

        // Stop looping if this was a partial final page
        if (items.length < pageSize) break;

        page++;

        // Pause 200ms before the next request to prevent too many requests error
        await delay(500);
    }

    return allHistory.slice(0, maxItems);
}
