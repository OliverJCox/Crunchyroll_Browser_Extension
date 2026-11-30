import { fetchWatchHistory } from '../utils/api.js';
import { analyseWatchHistory } from '../utils/analyser.js';
import { filterHistory } from '../utils/analyser.js';

document.addEventListener('DOMContentLoaded', async () => {
  try {
    const rawHistory = await fetchWatchHistory(100);
    console.log("Raw stats object: ", rawHistory);
    const filteredRawHistory = filterHistory(rawHistory, null, null, null, ["Sci-Fi"]);
    console.log('Filtered raw history:', filteredRawHistory);
    const stats = analyseWatchHistory(filteredRawHistory);
    console.log('Cleaned stats object:', stats);
  } catch (err) {
    console.error('Error:', err.message);
  }
});
