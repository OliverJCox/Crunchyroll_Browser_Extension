// Follows logic laid out in ..\ux_cocept\logic.png

import { fetchWatchHistory } from '../utils/api.js';
import { analyseWatchHistory, filterHistory } from '../utils/analyser.js';

let cachedHistory = [];
let topShowsChart = null;
let audioPieChart = null;

document.addEventListener('DOMContentLoaded', async () => {
  const statusBanner = document.getElementById('status-banner');
  const appContainer = document.getElementById('app-container');

  try {
    // 1. Fetch and store watch history in memory
    cachedHistory = await fetchWatchHistory();

    // 2. Populate dynamic genre checkboxes from all watched episodes
    populateGenreCheckboxes(cachedHistory);

    // 3. Initial full analysis & UI render
    const initialStats = analyseWatchHistory(cachedHistory);
    renderDashboard(initialStats);

    // Hide the status banner a show the interface
    statusBanner.classList.add('hidden'); 
    appContainer.classList.remove('hidden');

    // 4. Wire up Filter and Reset buttons
    document.getElementById('apply-filters-btn').addEventListener('click', handleApplyFilters);
    document.getElementById('reset-filters-btn').addEventListener('click', handleResetFilters);

  } catch (error) {
    statusBanner.textContent = error.message; // Show the error to the user through the interface
    statusBanner.classList.add('error');
  }
});

function populateGenreCheckboxes(historyItems) {
  const container = document.getElementById('genre-checkboxes');
  const uniqueGenres = new Set();

  historyItems.forEach(item => {
    const categories = item.panel?.episode_metadata?.tenant_categories;
    if (Array.isArray(categories)) {
      categories.forEach(cat => uniqueGenres.add(cat)); // Adds all genres to set
    }
  });

  container.innerHTML = '';
  Array.from(uniqueGenres).sort().forEach(genre => {
    const label = document.createElement('label');
    // Creates a checkbox where selecting it means adding the genre string, this is important 
    // to work with analyser.js
    label.innerHTML = `<input type="checkbox" value="${genre}"> ${genre}`;
    container.appendChild(label);
  });
}

function handleApplyFilters() {
  const startDate = document.getElementById('start-date').value || null;
  const endDate = document.getElementById('end-date').value || null;

  const selectedDays = Array.from(
    // # targets an id attribute rather than . which targets a class attribute
    document.querySelectorAll('#days-checkboxes input:checked') 
  ).map(checkBox => Number(checkBox.value));

  const selectedGenres = Array.from(
    document.querySelectorAll('#genre-checkboxes input:checked')
  ).map(checkBox => checkBox.value);

  // Pass arguments in the exact order filterHistory expects
  const filteredHistory = filterHistory(
    cachedHistory,
    startDate,
    endDate,
    selectedDays.length > 0 ? selectedDays : null,
    selectedGenres.length > 0 ? selectedGenres : null
  );

  renderDashboard(analyseWatchHistory(filteredHistory));
}

function handleResetFilters() {
  document.getElementById('start-date').value = '';
  document.getElementById('end-date').value = '';
  // Resets all checkboxed not just checked ones
  document.querySelectorAll('#days-checkboxes input, #genre-checkboxes input') 
    .forEach(checkBox => { checkBox.checked = false; });

  renderDashboard(analyseWatchHistory(cachedHistory));
}

function renderDashboard(stats) {
  // Update text stats
  document.getElementById('last-watched').textContent = stats.lastWatched || 'None';
  document.getElementById('total-episodes').textContent = stats.totalEpisodes;
  document.getElementById('unique-shows').textContent = stats.uniqueShows;
  document.getElementById('total-hours').textContent = stats.totalHours;
  document.getElementById('top-genre').textContent = stats.genres[0]?.name || 'None';

  // Render Horizontal Bar Chart (Top 5 Shows)
  renderTopShowsChart(stats.topShows);

  // Render Sub vs Dub Pie Chart with Percentages
  renderAudioPieChart(stats.audioBreakdown);
}

function renderTopShowsChart(topShows) {
  const renderingSurface = document.getElementById('topShowsChart').getContext('2d');
  if (topShowsChart) topShowsChart.destroy();

  topShowsChart = new Chart(renderingSurface, {
    type: 'bar',
    data: {
      labels: topShows.map(show => 
        show.title.length > 18 ? show.title.slice(0, 18) + '...' : show.title),
      datasets: [{
        label: 'Episodes',
        data: topShows.map(show => show.count),
        backgroundColor: '#09b0f8',
        borderRadius: 4
      }]
    },
    options: {
      indexAxis: 'y', // Horizontal bar graph
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        x: {
          ticks: { color: '#a0a8b8', precision: 0 },
          grid: { color: '#262a36' }
        },
        y: {
          ticks: { color: '#ffffff', font: { size: 10 } },
          grid: { display: false }
        }
      }
    }
  });
}

function renderAudioPieChart(audioBreakdown) {
  const renderingSurface = document.getElementById('audioPieChart').getContext('2d');
  if (audioPieChart) audioPieChart.destroy();

  const sub = audioBreakdown.sub || 0;
  const dub = audioBreakdown.dub || 0;
  const total = sub + dub || 1;

  const subPct = Math.round((sub / total) * 100);
  const dubPct = Math.round((dub / total) * 100);

  audioPieChart = new Chart(renderingSurface, {
    type: 'pie',
    data: {
      labels: [`Sub (${subPct}%)`, `Dub (${dubPct}%)`], // Backticks allow for variable insersion
      datasets: [{
        data: [sub, dub],
        backgroundColor: ['#09b0f8', '#f47521'],
        borderColor: '#12141a',
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: '#ffffff', font: { size: 11 }, boxWidth: 12 }
        }
      }
    }
  });
}
