import { fetchWatchHistory } from '../utils/api.js';
import { analyseWatchHistory } from '../utils/analyser.js';
import { filterHistory } from '../utils/analyser.js';

document.addEventListener('DOMContentLoaded', async () => {
  try {
    const rawHistory = await fetchWatchHistory();
    console.log("Raw stats object: ", rawHistory);
    const filteredRawHistory = filterHistory(rawHistory);
    console.log('Filtered raw history:', filteredRawHistory);
    const stats = analyseWatchHistory(filteredRawHistory);
    console.log('Cleaned stats object:', stats);
  } catch (err) {
    console.error('Error:', err.message);
  }
});
