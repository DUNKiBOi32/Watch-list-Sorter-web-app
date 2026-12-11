# Watchlist Sorter

A single-file web app for keeping one master watchlist of movies, series and anime. Add a title and a release date and the list sorts itself, oldest first. Track what you have watched, rate it out of 5 stars, and let the app suggest titles, whole franchises, studios and filmographies from public APIs.

No build step, no backend, no dependencies. Open `index.html` and it works. The page uses a few small files that sit next to it: `keys.html` (API key help), `theme.css` and `theme.js` (shared look and light/dark theme), and `sync.js` and `sync-config.js` (optional Google sync). Keep them in the same folder.

<!-- Add a screenshot: save it as docs/screenshot.png, then uncomment the line below. -->
<!-- ![Watchlist Sorter screenshot](docs/screenshot.png) -->

## Features

- **Light and dark mode.** A switch in the top corner picks Light, Match system, or Dark. The page follows your device by default, remembers your choice, and applies it before the page paints, so there is no flash. The choice carries over to the API keys page.
- **API keys button.** A button in the header opens the keys page. A green dot means a key is saved. An amber dot means none yet.
- **Collapsible Add a title box.** Fold it away when you only want to browse. The page remembers whether it was open.
- **Oscars page.** An **Oscars** button in the header opens `awards.html`. Pick a category (Best Picture, Director, the acting awards, screenplay, animated, international, cinematography and more). Filter by winners or nominees and by ceremony year. Tick films and add them to your watchlist, each with a note such as "Oscar winner: Best Picture 2024". Data comes from Wikidata. It needs no key.
- **Series without a key.** With no TMDB key, series are searched and filled in from TVmaze: suggestions in the Add box, genres, cover, description and the original streaming platform. Films still need a TMDB or OMDb key. Titles TVmaze cannot match are tried again once you add a key.
- **Genres and streaming platforms.** New titles get genres and "Stream:" platforms filled in automatically. Press **Update genres & platforms** to refresh the whole list, for example when a film moves to a new service. Pick your country next to the button, since availability differs by region. Filter the list by genre or platform. The **Platform** box you type in yourself is never changed.
- **For you page.** A **For you** button in the header opens `recommend.html`. It reads the genres of everything you have marked as watched, counts higher-rated titles more, and suggests movies, series and anime in the same genres. You can switch genres on and off, pick movies, series or anime, and add suggestions to your list. Each suggestion says which of your watched titles it is like. Movies and series need a TMDB key. Anime needs none.
- **Search scope.** **Update genres & platforms** and **Find missing films** only check what needs it by default: titles added in the last 14 days and titles never checked. Genre and platform updates also retry titles that found nothing a week ago. Choose **Whole list** in the scope menu beside them to check everything again.
- **Cover images.** Every title shows a poster next to it, or a film-reel placeholder when none is found. Covers come in when you pick a suggestion and when **Update genres & platforms** runs, so titles you added before this feature get theirs on the next update. To use your own picture, open **Edit** and paste a link into **Cover image link**. A cover you set yourself is never replaced. Clear the box to go back to the automatic one.
- **Details popup.** Click a title, its cover or any empty part of its card to open a popup with the cover, dates, scores, genres, platforms, your note and a description. The description loads the first time you open a title (TMDB for movies and series, AniList for anime, OMDb as a fallback) and is saved, so it opens instantly after that. Press Esc, click outside or use **Close** to dismiss it. **Edit** is one click away.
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
- **Google sign-in sync.** Optional. Restores your list and API keys on any device. See below.
- **Backup and restore.** Copy your whole list as text and paste it back in later or on another device.

## Getting started

Open `index.html` in any modern browser, or use the hosted version if you publish this with GitHub Pages.

Everything runs in your browser. Your list, ratings and API keys are saved in your browser's local storage. Nothing is sent to a server of mine, and nothing is shared between visitors.

### API keys

The page works without keys for manual use, for anime and for most series. Movie lookups, franchises, people, studios, recommendations and region-specific streaming need free keys:

| Service | What it is used for | Key |
| --- | --- | --- |
| [OMDb](https://www.omdbapi.com/apikey.aspx) | IMDb ratings and title search | Free, 1,000 requests a day |
| [TMDB](https://www.themoviedb.org/settings/api) | Franchises, people, studios and the OMDb fallback | Free, request an API key (v3) in your account settings |
| [AniList](https://anilist.co/graphiql) | Anime search, franchises, people and studios | No key needed |
| [TVmaze](https://www.tvmaze.com/api) | Series search, genres, covers, descriptions and the original streaming platform. Used when there is no TMDB key. | No key needed |

API keys are managed on their own page, `keys.html`. On a first visit with no keys saved, `index.html` shows a popup that links there. "Not now" hides the popup for the rest of that tab session.

- The page has numbered steps written for beginners, with a button that opens each sign-up page.
- Paste a key and it is saved and tested straight away. You see a green tick, or a plain explanation of what went wrong (for example, OMDb keys only work after you click the activation link in the email).
- Paste into the wrong box, paste a whole line such as `api_key=...`, or include stray spaces, and the page sorts it out. If you paste TMDB's long Read Access Token, it tells you to use the shorter API Key.
- A **Paste** button next to each box reads your clipboard, and **Remove this key** clears one.
- You only need TMDB to get started. OMDb is optional and adds IMDb ratings.
- `index.html` and `keys.html` must be served from the same place so they share saved keys.

Keys are stored only in your browser. Use the short TMDB "API Key (v3 auth)", not the long Read Access Token. For the TMDB application form, a personal project with `http://localhost` as the URL is fine.

## Sign in with Google (sync)

Sign in once and your list, ratings, API keys and dismissed franchises come back on any device, straight away. On a device with no saved keys, the first-visit popup has a **Restore with Google** button.

How it works:

- Your data is saved as one small file in your own Google Drive, in the hidden app-data folder. Only this app can read it. It does not show up in your Drive file list. There is still no server of mine in the middle.
- The app asks Google for three things: its private Drive folder, your email address (to show who is signed in), and sign-in itself. It cannot see your other Drive files.
- Changes upload a moment after you make them. When another device changed the online copy and this device has no unsynced edits, the page picks up the new copy. The first time you sign in on a device that already has a list, the two lists are merged by title (watched and the highest rating win). A title you deleted on one device can come back during that first merge. After that, deletions sync normally.
- Google sessions last about an hour. After that the account chip says **Reconnect**. One click renews it. Nothing is lost while signed out. Edits are kept on the device and upload on reconnect.
- **Sign out** keeps the list on that device. It stops syncing.
- Your API keys are part of the synced file. Anyone who can sign in to your Google account can restore them, so protect that account.

### Turning it on (one-time setup by whoever hosts the site)

The sign-in button stays hidden until the site has a Google client ID. It also needs to be served over `http://` or `https://`, so it does not work when you open `index.html` straight from disk.

1. In the [Google Cloud console](https://console.cloud.google.com/), create a project.
2. Enable the **Google Drive API** (APIs & Services > Library).
3. Set up the **OAuth consent screen** (APIs & Services > OAuth consent screen). Choose External, fill in the app name and your email, and add the scopes `.../auth/drive.appdata`, `openid` and `email`. Then **publish** the app. These scopes are non-sensitive, so Google does not require a verification review. Left in "Testing", only listed test users can sign in and sign-ins expire after 7 days.
4. Create credentials: **OAuth client ID**, type **Web application**. Under **Authorized JavaScript origins**, add your site's address (for example `https://yourname.github.io`) and `http://localhost:8000` for local testing. No redirect URI is needed.
5. Copy the client ID into `sync-config.js`:

   ```js
   window.WATCHLIST_SYNC = { googleClientId: '1234-abc.apps.googleusercontent.com' };
   ```

A client ID is public by design, so it is safe to commit.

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

- TVmaze only knows series, and it lists a show's original network or streaming service, not what is available in your country. Matching is by exact title, and the premiere year has to be within a year of your date, so films are not mistaken for series with the same name. TVmaze allows about two requests a second, so keyless updates run more slowly.
- Cover images load straight from TMDB, AniList and OMDb's image hosts, so those services see a request for each poster when the list is shown. If a link stops working, the placeholder appears. Use **Whole list** in the scope menu to refresh every cover.
- Recommendations only use watched titles that have genres. Press **Update genres & platforms** on the main page first. Suggestions are the popular, well-rated titles in your top genres, so they lean mainstream.
- Genres and platforms: movies and series need a TMDB key for both. With only an OMDb key you get genres but no platforms. Anime uses AniList and needs no key, but its streaming links are not tied to a country. Streaming data comes from JustWatch through TMDB, so it can lag behind real changes. Titles that cannot be matched are marked as looked up and show nothing. **Update genres & platforms** tries them again.
- Oscar data is volunteer-maintained on Wikidata. Older ceremonies are the most complete. The newest ceremony can be missing or partial, and a film with no English name there is skipped. Results are cached in your browser for 24 hours. **Reload from Wikidata** refreshes them.
- TMDB lists collections in release order, so a prequel released later (for example Star Wars Episodes I to III) will sort by its release date, not its story order.
- TMDB has no collections for TV series, so "Add whole franchise" works for films and anime only.
- Matching existing titles to API results is by similar wording and year, so an oddly named entry can show up as missing. Untick it.
- The OMDb free key allows 1,000 requests a day. After that the app falls back to TMDB.

## Credits

This product uses the TMDB API but is not endorsed or certified by TMDB.

Ratings and metadata also come from [OMDb](https://www.omdbapi.com/), [AniList](https://anilist.co/) and [TVmaze](https://www.tvmaze.com/) (CC BY-SA 4.0). Oscar winners and nominees come from [Wikidata](https://www.wikidata.org/) (CC0).

## License

Copyright (c) 2026 Abdullah. All rights reserved. See [LICENSE](LICENSE).

Data and images from TMDB, OMDb, AniList, JustWatch and Wikidata remain under those services' own terms.
