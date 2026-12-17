# Archive CTF template

A portable, browser-based investigation. Players follow a shift correction, inspect three camera reels, and recover a release flag. A copied desk notice, shift export and arcade souvenir provide plausible alternate answers. The ready-to-play example lives in **docs/**. It uses ordinary HTML, CSS, JavaScript and animated PNGs with relative URLs.

## Put the demo on a site

1. Select **Use this template** on GitHub or clone the repository.
2. Copy the **contents of `docs/`** into a directory on any static web host, such as `public/cases/night-desk/`. Open that directory’s `index.html`. Keep the files together when renaming or moving the folder.
3. For a discovery challenge, add a clue to an existing page. For a folder named `archive`, seven filing entries starting with **A R C H I V E** can reveal the directory. Let the player enter the path. A subtle reference on the homepage can point to the page with the filing entries. An optional HTML comment on the homepage can hold a forged mark found only in View Source. Test the route from the domain you give players.

```sh
git clone https://github.com/reigndownupon/archive-ctf-template.git
cd archive-ctf-template
```

For GitHub Pages, select **Settings → Pages → Deploy from a branch → main → /docs** in your own repository. A site running a CMS or a single-page app can serve the challenge from its static assets directory or embed the hosted page:

```html
<iframe src="./cases/night-desk/index.html" title="Night desk investigation"
        width="100%" height="720" loading="lazy"></iframe>
```

Use a directory URL with a trailing slash or link explicitly to `index.html`. The host needs to serve static files at that path. For a site builder without file hosting, point the iframe at the full URL of a separately hosted copy. Some CMS installations require the host to allow that embed.

## Make your own round

The included round is a public example. Choose new words, a flag prefix and a camera before using it for a scored event. Authoring requires Node.js 22 or newer. Playing a built round requires only a browser.

```sh
cp round.example.json round.local.json
# Edit round.local.json in your editor.
node tools/build.mjs round.local.json rounds/my-event
```

| Setting | Purpose |
| --- | --- |
| `title`, `brief` | Heading and player objective. Keep the objective solvable from the published evidence. |
| `prefix` | Flag prefix, such as `CTF` or `LAB`. |
| `approvedCamera` | Number from 1 to 3. The signed correction and reels use this setting. |
| `words` | Four lowercase camera words, each 1–10 letters, that open the genuine slip. |
| `decoyWords` | Four camera words that open the forged slip. |
| `realFlag`, `decoyFlag` | Exact marks issued by the release desk, including prefix, case and punctuation. Both use the configured prefix. Use a private configuration for your event. |

The builder generates fresh reels, updates the desk notice and arcade souvenir, and records the correct answer and a witness transcript. **Publish only `rounds/my-event/site/`**. Keep `host.txt` and `round.local.json` with the organizer. Each build takes a new output directory. To serve a custom round from GitHub Pages, replace the contents of `docs/` in your copy with the generated player files. Commit only the player files and the public example configuration. Local config and `rounds/` are gitignored.

The release desk uses the browser’s Web Crypto API. Serve the site over HTTPS or localhost. If embedding, the enclosing site should also use HTTPS. A player enters the camera words to open a slip. The player files contain sealed records, and both valid slips are displayed in the same way. The four words are separate from the exact flag. Static hosting keeps all player evidence available for offline analysis.

## Run a blind test

Give players the same starting URL and ask for their first release flag, elapsed time and evidence. The cameras play on demand and can be closed at any time. For a still-text solve, give the player only the witness transcript section of `host.txt`. Record any help and whether an AI could operate a browser or inspect animation. Use a fresh session for each AI attempt. Source inspection is possible on static hosting; the template makes no claim about AI solve rates. There is no telemetry or submission service. Organizers score reported answers.

## Reuse

You may copy, modify, host, embed and redistribute the template and its bundled demo assets for your own challenges.
