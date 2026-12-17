# Whose Team? World Cup birthplaces, 2018 and 2026

A one-page site showing where every player at the 2018 and 2026 FIFA World Cups was born.

## Run it

1. Unzip the folder and open it in VS Code (File > Open Folder).
2. Either:
   - double-click `index.html` in your file explorer to open it in a browser, or
   - install the **Live Server** extension in VS Code, right-click `index.html`, and choose **Open with Live Server**. The page reloads each time you save a file.

Everything runs locally. The only thing loaded from the internet is the fonts; without a connection the page falls back to system fonts.

## Structure

The page is a report in three acts. It opens on a pitch with one dot per 2026 player (violet if born abroad); click the ball, scroll or press Enter to kick off. Then come the Introduction, Act I The Squads, Act II The Shift, Act III The Routes, the data tables, the methodology and a short plain-text summary. A top bar appears once you leave the pitch.

## Files

- `index.html`: the page and all its text
- `css/style.css`: colors, type and layout
- `js/app.js`: works out every number and draws the charts and tables
- `js/vendor/d3.v7.min.js`: the d3 chart library
- `data/data.js`: the player data the page reads
- `data/world.js`: land outlines for the flow map (Natural Earth 1:110m, public domain)
- `data/*.csv`: the same data as spreadsheets (2026 players, 2018 players, country map points)

Every number in the text is calculated from the data when the page loads, so if you correct a row in `data/data.js`, the text and charts update with it.

## Sources

Squads from Wikipedia's "2026 FIFA World Cup squads" and "2018 FIFA World Cup squads" pages; birthplaces from Wikidata. Read December 11, 2026.
