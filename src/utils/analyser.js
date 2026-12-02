// Performs analysis on the raw data received from Crunchyroll's server 


export function analyseWatchHistory(historyItems) {
  if (!Array.isArray(historyItems) || historyItems.length === 0) {
    return {
    totalHours: 0,
    totalEpisodes: 0,
    uniqueShows: 0,
    topShows: [],
    audioBreakdown: { sub: 0, dub: 0 },
    dayOfWeekCounts: [0, 0, 0, 0, 0, 0, 0], // Sun -> Sat
    genres: [],
    lastWatched: ""
    };
  }

  let totalSeconds = 0;
  const showCounts = {};
  const audioBreakdown = { sub: 0, dub: 0 };
  const dayOfWeekCounts = [0, 0, 0, 0, 0, 0, 0];
  const genreCounts = {};
  let lastWatched = 'Unknown'

  // Get last fully watched episode
  for (let i = 0; i < historyItems.length; i++) {
      if (historyItems[i].fully_watched) {
      lastWatched = historyItems[i].panel?.title || 'Unknown';
      break
    }
  }

  historyItems.forEach(item => {
    const meta = item.panel?.episode_metadata || {};
    
    // 1. Accumulate watch time (fallback to full duration if playhead is 0/missing)
    const secondsWatched = item.playhead || Math.round((meta.duration_ms || 0) / 1000);
    totalSeconds += secondsWatched;

    // 2. Group episodes by series title
    const seriesTitle = meta.series_title || 'Unknown Series';
    showCounts[seriesTitle] = (showCounts[seriesTitle] || 0) + 1;

    // 3. Track Sub (ja-JP) vs Dub (anything else)
    if (meta.audio_locale === 'ja-JP') {
      audioBreakdown.sub += 1;
    } 
    else if (meta.audio_locale) {
      audioBreakdown.dub += 1;
    }

    // 4. Track which day of the week the episode was watched
    if (item.date_played) {
      const dayIndex = new Date(item.date_played).getDay(); // 0 = Sunday, 6 = Saturday
      dayOfWeekCounts[dayIndex] += 1;
    }

    // 5. Group episodes by genre
    const genre = meta.tenant_categories || 'Unknown Genre';
    if (Array.isArray(genre)) {
      genre.forEach(item => {
      genreCounts[item] = (genreCounts[item] || 0) + 1;
      })
    }
    else {
      genreCounts['Unknown Genre'] = (genreCounts['Unknown Genre'] || 0) + 1;
    }
  });

  // Sort shows by episode count descending and take top 5
  const topShows = Object.entries(showCounts)
  .map(([title, count]) => ({title: title, count: count}))
  // Compares each item in the array, subtracts the two and if result positive swaps them
  .sort((a, b) => b.count - a.count) 
  .slice(0, 5);

  // Sort genres by episode count
  const genres = Object.entries(genreCounts)
  .map(([name, count]) => ({name: name, count: count}))
  // Compares each item in the array, subtracts the two and if result positive swaps them
  .sort((a, b) => b.count - a.count) 


  return {
    totalHours: Number((totalSeconds / 3600).toFixed(1)),
    totalEpisodes: historyItems.length,
    uniqueShows: Object.keys(showCounts).length,
    topShows,
    audioBreakdown,
    dayOfWeekCounts,
    genres,
    lastWatched
  };
}

export function filterHistory(rawHistory, startdate = null, endDate = null, days = null, genres = null) {
  if (!Array.isArray(rawHistory) || rawHistory.length === 0) return [];

  /* Use of && and === null for start and end date replaced as if one is null and the other is 
  !null it evaluates to null, meaning a start or end date couldn't be selected on its own */ 

  let filteredHistory = [...rawHistory]; // Creating a copy to protect the actual history

  // 1. Filter by date ranges (handles start only, end only, or both)
  if (startdate) {
    const start = new Date(startdate);
    // Added to pevent error where selecting the same start and end day doesn't account for time 
    // during day
    start.setHours(0, 0, 0, 0);
    filteredHistory = filteredHistory.filter(item => new Date(item.date_played) >= start);
  }

  if (endDate) {
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999); // Include the entire end day
    filteredHistory = filteredHistory.filter(item => new Date(item.date_played) <= end);
  }

  // 2. Filter by days of the week (expects array of day indexes 0-6)
  if (Array.isArray(days) && days.length > 0) { // Fixed error with array never being null only []
    filteredHistory = filteredHistory.filter(item => {
      const dayIndex = new Date(item.date_played).getDay();
      // Changed from using in to .includes as in checks if the index exists not the element
      return days.includes(dayIndex);
    });
  }

  // 3. Filter by genres (expects array of genre strings)
  if (Array.isArray(genres) && genres.length > 0) {
    filteredHistory = filteredHistory.filter(item => {
      // Added protection against tenant_categories being undefined causing a crash
      const categories = item.panel?.episode_metadata?.tenant_categories || [];
      return categories.some(category => genres.includes(category));
    });
  }

  return filteredHistory;
}

