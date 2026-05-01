// Shared UI state drives all three charts.
const state = {
  genreFilter: 'All',
  artistFilter: 'All',
  selectedGenre: null,
  selectedTrackId: null,
  hoveredGenre: null,
  sortMode: 'desc',
  scatterX: 'danceability',
  scatterY: 'popularity'
};

const featureLabels = {
  danceability: 'Danceability',
  energy: 'Energy',
  tempo: 'Tempo',
  valence: 'Valence',
  popularity: 'Popularity'
};

const scatterOptions = ['danceability', 'energy', 'tempo', 'valence', 'popularity'];
const tooltip = d3.select('#tooltip');

let allData = [];

const parseRow = (row, index) => ({
  id: row.track_id || String(index),
  track_name: row.track_name?.trim() || 'Unknown track',
  artists: row.artists?.trim() || 'Unknown artist',
  primary_artist: (row.artists?.split(';')[0] || 'Unknown artist').trim(),
  track_genre: row.track_genre?.trim() || 'Unknown genre',
  popularity: Number(row.popularity) || 0,
  danceability: Number(row.danceability) || 0,
  energy: Number(row.energy) || 0,
  tempo: Number(row.tempo) || 0,
  valence: Number(row.valence) || 0
});

function initialize() {
  setupControls();
  loadData();
  window.addEventListener('resize', () => renderAll());
}

function setupControls() {
  d3.select('#genreFilter').on('change', function () {
    state.genreFilter = this.value;
    renderAll();
  });

  d3.select('#artistFilter').on('change', function () {
    state.artistFilter = this.value;
    renderAll();
  });

  d3.select('#sortToggle').on('click', () => {
    state.sortMode = state.sortMode === 'desc' ? 'asc' : 'desc';
    d3.select('#sortToggle').text(`Sort: ${state.sortMode === 'desc' ? 'Descending' : 'Ascending'}`);
    renderAll();
  });

  d3.select('#scatterX').on('change', function () {
    state.scatterX = this.value;
    if (state.scatterX === state.scatterY) {
      state.scatterY = scatterOptions.find((option) => option !== state.scatterX) || 'popularity';
      d3.select('#scatterY').property('value', state.scatterY);
    }
    renderAll();
  });

  d3.select('#scatterY').on('change', function () {
    state.scatterY = this.value;
    if (state.scatterX === state.scatterY) {
      state.scatterX = scatterOptions.find((option) => option !== state.scatterY) || 'danceability';
      d3.select('#scatterX').property('value', state.scatterX);
    }
    renderAll();
  });

  d3.select('#resetButton').on('click', () => {
    state.genreFilter = 'All';
    state.artistFilter = 'All';
    state.selectedGenre = null;
    state.selectedTrackId = null;
    state.hoveredGenre = null;
    state.sortMode = 'desc';
    state.scatterX = 'danceability';
    state.scatterY = 'popularity';

    d3.select('#genreFilter').property('value', 'All');
    d3.select('#artistFilter').property('value', 'All');
    d3.select('#scatterX').property('value', state.scatterX);
    d3.select('#scatterY').property('value', state.scatterY);
    d3.select('#sortToggle').text('Sort: Descending');

    renderAll();
  });
}

async function loadData() {
  try {
    const rows = await d3.csv('spotify.csv', (row, index) => parseRow(row, index));
    allData = rows.filter((row) => row.track_name && row.track_genre);
    populateFilterOptions(allData);
    renderAll();
  } catch (error) {
    console.error('Unable to load spotify.csv', error);
    d3.select('.page-shell').append('div').attr('class', 'panel').html(
      '<strong>Dataset load failed.</strong><p>Make sure spotify.csv is in the project root and the page is served through GitHub Pages or a local web server.</p>'
    );
  }
}

function populateFilterOptions(data) {
  const genreOptions = ['All', ...new Set(data.map((d) => d.track_genre))].sort((a, b) => a.localeCompare(b));
  const artistOptions = ['All', ...new Set(data.map((d) => d.primary_artist))].sort((a, b) => a.localeCompare(b));

  d3.select('#genreFilter')
    .selectAll('option')
    .data(genreOptions)
    .join('option')
    .attr('value', (d) => d)
    .text((d) => d);

  d3.select('#artistFilter')
    .selectAll('option')
    .data(artistOptions)
    .join('option')
    .attr('value', (d) => d)
    .text((d) => d);

  d3.select('#scatterX')
    .selectAll('option')
    .data(scatterOptions.filter((option) => option !== 'popularity'))
    .join('option')
    .attr('value', (d) => d)
    .text((d) => featureLabels[d]);

  d3.select('#scatterY')
    .selectAll('option')
    .data(scatterOptions)
    .join('option')
    .attr('value', (d) => d)
    .text((d) => featureLabels[d]);

  d3.select('#scatterX').property('value', state.scatterX);
  d3.select('#scatterY').property('value', state.scatterY);
}

function getFilteredData() {
  return allData.filter((row) => {
    const genreMatch = state.genreFilter === 'All' || row.track_genre === state.genreFilter;
    const artistMatch = state.artistFilter === 'All' || row.primary_artist === state.artistFilter;
    return genreMatch && artistMatch;
  });
}

function renderAll() {
  if (!allData.length) {
    return;
  }

  const filteredData = getFilteredData();
  updateSummary(filteredData);
  renderBarChart(filteredData);
  renderScatterPlot(filteredData);
  renderDonutChart(filteredData);
  syncHighlights();
}

function updateSummary(data) {
  const totalTracks = data.length;
  const uniqueGenres = new Set(data.map((d) => d.track_genre)).size;
  const averagePopularity = d3.mean(data, (d) => d.popularity) || 0;
  const averageEnergy = d3.mean(data, (d) => d.energy) || 0;

  d3.select('#totalTracks').text(totalTracks.toLocaleString());
  d3.select('#uniqueGenres').text(uniqueGenres.toLocaleString());
  d3.select('#averagePopularity').text(averagePopularity.toFixed(1));
  d3.select('#averageEnergy').text(averageEnergy.toFixed(2));
}

function renderEmptyState(svg, width, height, message) {
  svg.attr('viewBox', `0 0 ${width} ${height}`);
  const g = svg.append('g').attr('transform', `translate(${width / 2},${height / 2})`);
  g.append('text')
    .attr('text-anchor', 'middle')
    .attr('fill', '#5d6a7c')
    .attr('font-size', 14)
    .attr('font-weight', 700)
    .text(message);
}

function renderBarChart(data) {
  const svg = d3.select('#barChart');
  svg.selectAll('*').remove();

  const margins = { top: 16, right: 60, bottom: 36, left: 190 };
  const chartWidth = svg.node().parentElement.clientWidth;
  if (!data.length) {
    renderEmptyState(svg, chartWidth, 240, 'No tracks match the current filters.');
    return;
  }

  const groups = d3.rollups(
    data,
    (values) => ({
      avgPopularity: d3.mean(values, (d) => d.popularity) || 0,
      count: values.length
    }),
    (d) => d.track_genre
  ).map(([genre, metrics]) => ({ genre, ...metrics }));

  const sortedGroups = groups.sort((a, b) =>
    state.sortMode === 'asc'
      ? d3.ascending(a.avgPopularity, b.avgPopularity)
      : d3.descending(a.avgPopularity, b.avgPopularity)
  );

  const barHeight = 28;
  const innerHeight = Math.max(sortedGroups.length * barHeight, 180);
  const width = chartWidth;
  const height = innerHeight + margins.top + margins.bottom;
  const innerWidth = width - margins.left - margins.right;

  svg.attr('viewBox', `0 0 ${width} ${height}`);

  const g = svg.append('g').attr('transform', `translate(${margins.left},${margins.top})`);
  const x = d3.scaleLinear().domain([0, 100]).nice().range([0, innerWidth]);
  const y = d3.scaleBand().domain(sortedGroups.map((d) => d.genre)).range([0, innerHeight]).padding(0.22);
  const color = d3.scaleSequential(d3.interpolateYlOrRd).domain([0, 100]);

  g.append('g').attr('class', 'grid').call(d3.axisTop(x).ticks(5).tickSize(-innerHeight).tickFormat(''));
  g.append('g').attr('class', 'axis').call(d3.axisLeft(y).tickSize(0)).selectAll('text').style('font-weight', 600);

  const xAxis = g.append('g').attr('class', 'axis').attr('transform', `translate(0,${innerHeight})`).call(d3.axisBottom(x).ticks(6));
  xAxis
    .append('text')
    .attr('x', innerWidth)
    .attr('y', 30)
    .attr('fill', 'currentColor')
    .attr('text-anchor', 'end')
    .text('Average popularity');

  const bars = g
    .selectAll('.bar')
    .data(sortedGroups, (d) => d.genre)
    .join('rect')
    .attr('class', 'bar')
    .attr('x', 0)
    .attr('y', (d) => y(d.genre))
    .attr('height', y.bandwidth())
    .attr('width', (d) => x(d.avgPopularity))
    .attr('rx', 9)
    .attr('fill', (d) => color(d.avgPopularity))
    .attr('opacity', 0.92)
    .on('mouseenter', function (event, d) {
      state.hoveredGenre = d.genre;
      showTooltip(event, tooltipHtmlForGenre(d));
      syncHighlights();
    })
    .on('mousemove', moveTooltip)
    .on('mouseleave', function () {
      state.hoveredGenre = null;
      hideTooltip();
      syncHighlights();
    })
    .on('click', function (_, d) {
      state.selectedGenre = state.selectedGenre === d.genre ? null : d.genre;
      state.selectedTrackId = null;
      renderAll();
    });

  bars
    .classed('selected', (d) => d.genre === state.selectedGenre)
    .classed('hovered', (d) => d.genre === state.hoveredGenre)
    .classed('dimmed', (d) => state.selectedGenre && d.genre !== state.selectedGenre && d.genre !== state.hoveredGenre);

  g.selectAll('.bar-label')
    .data(sortedGroups, (d) => d.genre)
    .join('text')
    .attr('class', 'bar-label')
    .attr('x', (d) => x(d.avgPopularity) + 8)
    .attr('y', (d) => y(d.genre) + y.bandwidth() / 2 + 4)
    .attr('fill', '#20324a')
    .attr('font-size', 12)
    .attr('font-weight', 700)
    .text((d) => `${d.avgPopularity.toFixed(1)} (${d.count})`);
}

function syncHighlights() {
  // Hover is treated as a lightweight state update so the charts do not flicker.
  const activeGenre = state.hoveredGenre || state.selectedGenre;

  d3.selectAll('.bar')
    .classed('selected', (d) => d.genre === state.selectedGenre)
    .classed('hovered', (d) => d.genre === state.hoveredGenre)
    .classed('dimmed', (d) => {
      if (!activeGenre) {
        return false;
      }
      return d.genre !== activeGenre;
    });

  d3.selectAll('.point')
    .classed('selected', (d) => d.id === state.selectedTrackId)
    .classed('hovered', (d) => state.hoveredGenre && d.track_genre === state.hoveredGenre)
    .classed('dimmed', (d) => {
      if (state.selectedTrackId) {
        return d.id !== state.selectedTrackId;
      }
      if (activeGenre) {
        return d.track_genre !== activeGenre;
      }
      return false;
    });

  d3.selectAll('.donut-slice')
    .classed('selected', (d) => d.data.genre === state.selectedGenre)
    .classed('hovered', (d) => d.data.genre === state.hoveredGenre)
    .classed('dimmed', (d) => {
      if (!activeGenre) {
        return false;
      }
      return d.data.genre !== activeGenre && d.data.genre !== 'Others';
    });

  d3.selectAll('.legend-item').classed('dimmed', (d) => {
    if (!state.selectedGenre) {
      return false;
    }
    return d.genre !== state.selectedGenre && d.genre !== 'Others';
  });

  d3.selectAll('.scatter-title').text(`Linked genre focus: ${activeGenre || 'None'}`);
}
function renderScatterPlot(data) {
  const svg = d3.select('#scatterPlot');
  svg.selectAll('*').remove();

  const margins = { top: 22, right: 18, bottom: 56, left: 64 };
  const width = svg.node().parentElement.clientWidth;
  const height = 390;
  if (!data.length) {
    renderEmptyState(svg, width, height, 'No tracks match the current filters.');
    return;
  }

  const innerWidth = width - margins.left - margins.right;
  const innerHeight = height - margins.top - margins.bottom;

  svg.attr('viewBox', `0 0 ${width} ${height}`);

  const g = svg.append('g').attr('transform', `translate(${margins.left},${margins.top})`);
  const xValue = (d) => d[state.scatterX];
  const yValue = (d) => d[state.scatterY];
  const x = d3.scaleLinear().domain(d3.extent(data, xValue)).nice().range([0, innerWidth]);
  const y = d3.scaleLinear().domain(d3.extent(data, yValue)).nice().range([innerHeight, 0]);
  const radius = d3.scaleSqrt().domain(d3.extent(data, (d) => d.energy)).range([3, 10]);
  const color = d3.scaleSequential(d3.interpolateTurbo).domain([0, 100]);

  g.append('g').attr('class', 'grid').call(d3.axisLeft(y).ticks(6).tickSize(-innerWidth).tickFormat(''));
  g.append('g').attr('class', 'axis').call(d3.axisLeft(y).ticks(6));

  const xAxis = g.append('g').attr('class', 'axis').attr('transform', `translate(0,${innerHeight})`).call(d3.axisBottom(x).ticks(7));
  xAxis
    .append('text')
    .attr('x', innerWidth)
    .attr('y', 40)
    .attr('fill', 'currentColor')
    .attr('text-anchor', 'end')
    .text(featureLabels[state.scatterX]);

  g.append('text')
    .attr('x', -innerHeight / 2)
    .attr('y', -42)
    .attr('transform', 'rotate(-90)')
    .attr('fill', 'currentColor')
    .attr('font-size', 12)
    .attr('font-weight', 700)
    .text(featureLabels[state.scatterY]);

  const points = g
    .selectAll('.point')
    .data(data, (d) => d.id)
    .join('circle')
    .attr('class', 'point')
    .attr('cx', (d) => x(xValue(d)))
    .attr('cy', (d) => y(yValue(d)))
    .attr('r', (d) => radius(d.energy))
    .attr('fill', (d) => color(d.popularity))
    .attr('fill-opacity', 0.82)
    .attr('stroke', 'rgba(255,255,255,0.82)')
    .attr('stroke-width', 1)
    .on('mouseenter', function (event, d) {
      showTooltip(event, tooltipHtmlForTrack(d));
      d3.select(this).raise();
    })
    .on('mousemove', moveTooltip)
    .on('mouseleave', hideTooltip)
    .on('click', function (_, d) {
      state.selectedTrackId = state.selectedTrackId === d.id ? null : d.id;
      state.selectedGenre = d.track_genre;
      renderAll();
    });

  points
    .classed('selected', (d) => d.id === state.selectedTrackId)
    .classed('hovered', (d) => state.hoveredGenre && d.track_genre === state.hoveredGenre)
    .classed('dimmed', (d) => {
      if (state.selectedTrackId) {
        return d.id !== state.selectedTrackId;
      }
      if (state.selectedGenre) {
        return d.track_genre !== state.selectedGenre;
      }
      if (state.hoveredGenre) {
        return d.track_genre !== state.hoveredGenre;
      }
      return false;
    });

  svg.selectAll('.scatter-title').data([0]).join('text')
    .attr('class', 'scatter-title')
    .attr('x', margins.left)
    .attr('y', 18)
    .attr('fill', 'currentColor')
    .attr('font-size', 12)
    .attr('font-weight', 700)
    .text(`Linked genre focus: ${state.selectedGenre || state.hoveredGenre || 'None'}`);

  renderScatterLegend(svg, width);
}

function renderScatterLegend(svg, width) {
  svg.selectAll('.scatter-legend').remove();
  svg.selectAll('defs').remove();

  const defs = svg.append('defs');
  const gradient = defs.append('linearGradient').attr('id', 'popularity-gradient').attr('x1', '0%').attr('x2', '100%');
  gradient.append('stop').attr('offset', '0%').attr('stop-color', d3.interpolateTurbo(0));
  gradient.append('stop').attr('offset', '50%').attr('stop-color', d3.interpolateTurbo(0.5));
  gradient.append('stop').attr('offset', '100%').attr('stop-color', d3.interpolateTurbo(1));

  const legend = svg.append('g').attr('class', 'scatter-legend').attr('transform', `translate(${width - 184},20)`);
  legend.append('text').attr('x', 0).attr('y', -4).attr('fill', 'currentColor').attr('font-size', 11).attr('font-weight', 700).text('Popularity color scale');
  legend.append('rect').attr('width', 150).attr('height', 12).attr('rx', 6).attr('fill', 'url(#popularity-gradient)');
  legend.append('text').attr('x', 0).attr('y', 28).attr('fill', '#5d6a7c').attr('font-size', 10).text('Low');
  legend.append('text').attr('x', 150).attr('y', 28).attr('fill', '#5d6a7c').attr('font-size', 10).attr('text-anchor', 'end').text('High');
}

function renderDonutChart(data) {
  const svg = d3.select('#donutChart');
  svg.selectAll('*').remove();

  const width = svg.node().parentElement.clientWidth;
  const height = 390;
  if (!data.length) {
    renderEmptyState(svg, width, height, 'No tracks match the current filters.');
    return;
  }

  const radius = Math.min(width, height) / 2 - 18;
  const innerRadius = radius * 0.58;
  const chartData = buildDonutData(data);
  const color = d3.scaleOrdinal().domain(chartData.map((d) => d.genre)).range(d3.schemeTableau10.concat(d3.schemeSet3));

  svg.attr('viewBox', `0 0 ${width} ${height}`);

  const g = svg.append('g').attr('transform', `translate(${width / 2 - 110},${height / 2})`);
  const pie = d3.pie().sort(null).value((d) => d.count);
  const arc = d3.arc().innerRadius(innerRadius).outerRadius(radius);
  const labelArc = d3.arc().innerRadius(radius + 14).outerRadius(radius + 14);

  const slices = g
    .selectAll('.donut-slice')
    .data(pie(chartData), (d) => d.data.genre)
    .join('path')
    .attr('class', 'donut-slice')
    .attr('fill', (d) => color(d.data.genre))
    .attr('stroke', 'rgba(255,255,255,0.9)')
    .attr('stroke-width', 1.5)
    .attr('d', arc)
    .on('mouseenter', function (event, d) {
      showTooltip(event, tooltipHtmlForDonut(d.data, chartData));
    })
    .on('mousemove', moveTooltip)
    .on('mouseleave', hideTooltip)
    .on('click', function (_, d) {
      state.selectedGenre = state.selectedGenre === d.data.genre ? null : d.data.genre;
      state.selectedTrackId = null;
      renderAll();
    });

  slices
    .classed('selected', (d) => d.data.genre === state.selectedGenre)
    .classed('hovered', (d) => d.data.genre === state.hoveredGenre)
    .classed('dimmed', (d) => state.selectedGenre && d.data.genre !== state.selectedGenre && d.data.genre !== state.hoveredGenre);

  g.selectAll('.donut-label')
    .data(pie(chartData), (d) => d.data.genre)
    .join('text')
    .attr('class', 'donut-label')
    .attr('transform', (d) => `translate(${labelArc.centroid(d)})`)
    .attr('text-anchor', (d) => (midAngle(d) < Math.PI ? 'start' : 'end'))
    .attr('fill', 'currentColor')
    .attr('font-size', 11)
    .attr('font-weight', 700)
    .text((d) => (d.data.count / data.length >= 0.06 ? d.data.genre : ''));

  svg.selectAll('.donut-center').data([0]).join('text')
    .attr('class', 'donut-center')
    .attr('x', width / 2 - 110)
    .attr('y', height / 2 - 8)
    .attr('text-anchor', 'middle')
    .attr('fill', 'currentColor')
    .attr('font-size', 20)
    .attr('font-weight', 800)
    .text(`${data.length.toLocaleString()}`);

  svg.selectAll('.donut-center-subtitle').data([0]).join('text')
    .attr('class', 'donut-center-subtitle')
    .attr('x', width / 2 - 110)
    .attr('y', height / 2 + 14)
    .attr('text-anchor', 'middle')
    .attr('fill', '#5d6a7c')
    .attr('font-size', 11)
    .text(state.selectedGenre ? `Filtered genre: ${state.selectedGenre}` : 'Filtered tracks');

  renderDonutLegend(svg, chartData, width, color);
}

function buildDonutData(data) {
  // Keep the donut readable by grouping smaller genres into an Others slice.
  const counts = d3.rollups(data, (values) => values.length, (d) => d.track_genre)
    .map(([genre, count]) => ({ genre, count }))
    .sort((a, b) => d3.descending(a.count, b.count));

  if (!state.selectedGenre) {
    const topGenres = counts.slice(0, 7);
    const remainder = counts.slice(7).reduce((sum, item) => sum + item.count, 0);
    return remainder > 0 ? [...topGenres, { genre: 'Others', count: remainder }] : topGenres;
  }

  const selected = counts.find((item) => item.genre === state.selectedGenre);
  const rest = counts.filter((item) => item.genre !== state.selectedGenre);
  const topGenres = rest.slice(0, 6);
  const remainder = rest.slice(6).reduce((sum, item) => sum + item.count, 0);
  const pieces = selected ? [selected, ...topGenres] : topGenres;
  if (remainder > 0) {
    pieces.push({ genre: 'Others', count: remainder });
  }
  return pieces;
}

function renderDonutLegend(svg, chartData, width, color) {
  svg.selectAll('.legend-layer').remove();
  const legendGroup = svg.append('g').attr('class', 'legend-layer').attr('transform', `translate(${width - 160},24)`);
  const items = legendGroup.selectAll('.legend-item-group').data(chartData).join('g').attr('class', 'legend-item-group legend-item').attr('transform', (_, index) => `translate(0,${index * 22})`);

  items.append('rect').attr('class', 'legend-swatch').attr('width', 12).attr('height', 12).attr('rx', 4).attr('fill', (d) => color(d.genre));
  items.append('text').attr('x', 18).attr('y', 10).attr('fill', 'currentColor').text((d) => d.genre);

  items.classed('dimmed', (d) => state.selectedGenre && d.genre !== state.selectedGenre && d.genre !== 'Others');
}

function tooltipHtmlForTrack(d) {
  return `
    <strong>${escapeHtml(d.track_name)}</strong>
    Artist: ${escapeHtml(d.artists)}<br/>
    Genre: ${escapeHtml(d.track_genre)}<br/>
    Popularity: ${d.popularity.toFixed(1)}<br/>
    Danceability: ${d.danceability.toFixed(3)}<br/>
    Energy: ${d.energy.toFixed(3)}<br/>
    Tempo: ${d.tempo.toFixed(1)}<br/>
    Valence: ${d.valence.toFixed(3)}
  `;
}

function tooltipHtmlForGenre(d) {
  return `
    <strong>${escapeHtml(d.genre)}</strong>
    Average popularity: ${d.avgPopularity.toFixed(1)}<br/>
    Track count: ${d.count}
  `;
}

function tooltipHtmlForDonut(d, chartData) {
  const total = d3.sum(chartData, (item) => item.count) || 1;
  return `
    <strong>${escapeHtml(d.genre)}</strong>
    Tracks: ${d.count.toLocaleString()}<br/>
    Share of filtered set: ${((d.count / total) * 100).toFixed(1)}%
  `;
}

function showTooltip(event, html) {
  tooltip.html(html).classed('show', true).attr('aria-hidden', 'false');
  moveTooltip(event);
}

function moveTooltip(event) {
  const offset = 16;
  const tooltipNode = tooltip.node();
  const width = tooltipNode.offsetWidth || 260;
  const height = tooltipNode.offsetHeight || 100;
  const x = Math.min(window.innerWidth - width - 12, event.clientX + offset);
  const y = Math.min(window.innerHeight - height - 12, event.clientY + offset);
  tooltip.style('left', `${Math.max(12, x)}px`).style('top', `${Math.max(12, y)}px`);
}

function hideTooltip() {
  tooltip.classed('show', false).attr('aria-hidden', 'true');
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function midAngle(d) {
  return d.startAngle + (d.endAngle - d.startAngle) / 2;
}

initialize();