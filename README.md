# Watchlist Sorter

A single-file web app for keeping one master watchlist of movies, series and anime. Add a title and a release date and the list sorts itself, oldest first. Track what you have watched, rate it out of 5 stars, and let the app suggest titles, whole franchises, studios and filmographies from public APIs.

No build step, no backend, no dependencies. Open `index.html` and it works. The page uses three small files that sit next to it: `keys.html` (API key help), `theme.css` and `theme.js` (shared look and light/dark theme). Keep them in the same folder.

<!-- Add a screenshot: save it as docs/screenshot.png, then uncomment the line below. -->
<!-- ![Watchlist Sorter screenshot](docs/screenshot.png) -->

## Features

- **Light and dark mode.** A switch in the top corner picks Light, Match system, or Dark. The page follows your device by default, remembers your choice, and applies it before the page paints, so there is no flash. The choice carries over to the API keys page.
- **Auto-sorted list.** Titles sort by release date. Titles with no date sit at the bottom.
- **To watch and Watched tabs.** Ticking a title, or giving it a star rating, moves it to Watched. A title is only ever in one tab.
- **5-star ratings.** Click a star to rate, click the same star again to clear.
- **Search and duplicate protection.** Search your own list, and get a warning while typing if the title is already there.
- **Typeahead suggestions.** Start typing a title and pick a match to fill in the official title, release date and score.
- **Add a whole franchise.** From a suggestion, add every film in its collection, or every season and film in an anime chain.
- **Find missing films.** Scans your list and shows franchise entries you have not added yet, one franchise at a time.
- **Search a director, actor or studio.** Get a checklist of their work and add what you want. Directors include writing and story credits.
- **Scores.** Fetch IMDb ratings (via OMDb), TMDB scores and AniList scores for released titles.
- **API fallback.** When the daily OMDb limit runs out, searches and scores switch to TMDB on their own.
- **Backup and restore.** Copy your whole list as text and paste it back in later or on another device.

## Getting started

Open `index.html` in any modern browser, or use the hosted version if you publish this with GitHub Pages.

Everything runs in your browser. Your list, ratings and API keys are saved in your browser's local storage. Nothing is sent to a server of mine, and nothing is shared between visitors.

### API keys

The page works without keys for manual use and for anime. Movie and series lookups need free keys:

| Service | What it is used for | Key |
| --- | --- | --- |
| [OMDb](https://www.omdbapi.com/apikey.aspx) | IMDb ratings and title search | Free, 1,000 requests a day |
| [TMDB](https://www.themoviedb.org/settings/api) | Franchises, people, studios and the OMDb fallback | Free, request an API key (v3) in your account settings |
| [AniList](https://anilist.co/graphiql) | Anime search, franchises, people and studios | No key needed |

API keys are managed on their own page, `keys.html`. On a first visit with no keys saved, `index.html` shows a popup that links there. "Not now" hides the popup for the rest of that tab session.

- The page has numbered steps written for beginners, with a button that opens each sign-up page.
- Paste a key and it is saved and tested straight away. You see a green tick, or a plain explanation of what went wrong (for example, OMDb keys only work after you click the activation link in the email).
- Paste into the wrong box, paste a whole line such as `api_key=...`, or include stray spaces, and the page sorts it out. If you paste TMDB's long Read Access Token, it tells you to use the shorter API Key.
- A **Paste** button next to each box reads your clipboard, and **Remove this key** clears one.
- You only need TMDB to get started. OMDb is optional and adds IMDb ratings.
- `index.html` and `keys.html` must be served from the same place so they share saved keys.

Keys are stored only in your browser. Use the short TMDB "API Key (v3 auth)", not the long Read Access Token. For the TMDB application form, a personal project with `http://localhost` as the URL is fine.

## Backing up your list

Your list lives in one browser. To move it or keep a copy, press **Copy backup**, then paste the text into **Restore from backup** on the other browser or device.

If you open the file from a different path or host, the browser treats it as a different site and shows an empty list. Restore a backup to bring your list across.

## How it works

- Plain HTML, CSS and JavaScript with no frameworks. Colours, spacing and component styles are CSS variables in `theme.css`, with a dark set under `html[data-theme="dark"]`.
- Sorting uses release date, with ties kept in the order you added them.
- Franchise lookups use TMDB collections for films and AniList prequel and sequel relations for anime.
- Duplicate checks compare titles after removing punctuation, a leading "The", and an "(anime)" tag.
- Suggestions are debounced and stale replies are dropped, so quick typing never shows old results.

## Known limits

- TMDB lists collections in release order, so a prequel released later (for example Star Wars Episodes I to III) will sort by its release date, not its story order.
- TMDB has no collections for TV series, so "Add whole franchise" works for films and anime only.
- Matching existing titles to API results is by similar wording and year, so an oddly named entry can show up as missing. Untick it.
- The OMDb free key allows 1,000 requests a day. After that the app falls back to TMDB.

## Credits

This product uses the TMDB API but is not endorsed or certified by TMDB.

Ratings and metadata also come from [OMDb](https://www.omdbapi.com/) and [AniList](https://anilist.co/).

## License

MIT. See [LICENSE](LICENSE).
