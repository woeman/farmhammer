# Farmhammer

Turn-based squad tactics on a farm that has had enough. The animals want the farm. An old dimension has heard them, and sent parts.

Farmhammer runs in the browser and installs to a phone's home screen.

## Run it

There is no build step. Serve the folder and open it:

```
npm start        # http://localhost:8080
npm test
```

Any static host can deploy `main` as it is, from the root of the repository. All paths are relative, so it also works from a sub-folder such as GitHub Pages.

## Install it on a phone

- **iPhone:** open the site in Safari, tap Share, then Add to Home Screen.
- **Android:** open the site in Chrome, then choose Install app from the menu.

## Layout

| Path | What it holds |
| --- | --- |
| `index.html` | The app |
| `src/` | Game code and styles |
| `assets/` | Icons, fonts and 3D models |
| `vendor/` | three.js, bundled and checked in |
| `tools/` | Scripts that prepare models and the three.js bundle; not needed to play |
| `manifest-*.webmanifest` | One install manifest for each icon |
| `sw.js` | Offline support |
| `docs/` | The game bible |

## Art styles

The page shows one battlefield in four styles, side by side, until Will picks one. `src/scene/` builds the yard once, and each file in `src/styles/` decides what its surfaces are made of and how the picture is finished.

The 3D models and icons were generated with Meshy from our own written designs. The fonts are Grenze and Grenze Gotisch, under the SIL Open Font License.

## House rules

- `main` only changes by pull request, and only Will merges.
- Humans are driven off the farm, never killed.
- Names, factions, art and rules text are our own.
