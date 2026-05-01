# Spotify Music Analytics Dashboard

An interactive single-page D3.js dashboard for Spotify track analytics. It uses the provided Spotify tracks CSV dataset to explore average genre popularity, track-level audio features, and genre distribution.

## Features

- D3.js v7 with SVG-based charts
- Responsive dashboard layout
- Coordinated interactions across charts
- Custom tooltips with detailed track information
- Filter controls for genre and artist
- Scatter axis reconfiguration
- Popularity sorting toggle for the bar chart
- Animated updates and transitions

## Charts

1. Bar chart: average popularity by genre
2. Scatter plot: danceability vs. popularity by default, with reconfigurable axes
3. Donut chart: genre distribution in the filtered dataset

## Interaction Types Implemented

- Select: click bars or scatter points to select genres and tracks
- Filter: dropdowns for genre and artist
- Encode: point size maps to energy and color maps to popularity range
- Connect: hovering a genre bar highlights related scatter points; selecting a genre updates the donut emphasis
- Reconfigure: sort ascending/descending and switch scatter axes
- Elaborate: detailed tooltips show track, artist, genre, popularity, danceability, energy, tempo, and valence
- Abstract: summary cards and aggregated genre charts provide high-level views

## Project Structure

- `index.html`
- `style.css`
- `script.js`
- `spotify.csv`
- `README.md`

## Running Locally

Because the page loads `spotify.csv` with `d3.csv`, serve the folder through a local web server instead of opening the HTML file directly.

Example options:

- VS Code Live Server
- Python simple server: `python -m http.server`

Then open the local URL in your browser.

## GitHub Pages Deployment

1. Put all project files in the root of your repository.
2. Make sure `index.html` references `style.css`, `script.js`, and `spotify.csv` with relative paths.
3. Enable GitHub Pages in the repository settings.
4. Set the Pages source to the root branch folder that contains these files.
5. Wait for the site to publish, then open the GitHub Pages URL.

The project is already configured for GitHub Pages because it uses relative asset paths only.

## Notes

- The artist filter uses the first credited artist from the CSV row to keep the dropdown usable.
- If the dataset file is renamed, update the path in `script.js`.