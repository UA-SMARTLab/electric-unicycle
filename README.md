# Electric unicycle: from one sketch to a 3D product

An interactive product website and AIPPD test case: sketch to 3D object, timeline, film, exploded view, assembly, production, toolpath, load tests, power and electronics, use, colors and review.
It ends with a second design that started from one written prompt, with repairs to play through and an airflow simulation.
It is plain HTML, CSS and JavaScript. There is nothing to build or install.

## Put it on GitHub Pages

1. Make a new repository on github.com, for example `unicycle`.
2. Choose **Add file > Upload files**, drag in everything in this folder, and commit.
   `index.html` must be at the top level of the repository.
3. Open **Settings > Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`, and save.
4. After a minute or two the site is at `https://YOUR-NAME.github.io/unicycle/`.

From a terminal, with the GitHub CLI:

```
git init -b main && git add . && git commit -m "Product website"
gh repo create unicycle --public --source . --push
gh api -X POST repos/{owner}/{repo}/pages -f "source[branch]=main" -f "source[path]=/"
```

## Look at it on your own computer

Opening `index.html` by double-clicking does not work, because browsers block 3D files loaded that way. In this folder, run:

```
python3 -m http.server
```

Then open http://localhost:8000.

## Change things

| What | Where |
| --- | --- |
| Texts, part descriptions, color presets | `js/content.js` and `index.html` |
| Assembly and production steps | `data/story.json` |
| Colors, type and layout of the page | `css/site.css` |
| Electronic components, links and schematics | `js/electronics.js` |
| The second design: repair steps and texts | `js/second.js`, and `index.html` from `id="second"` on |
| How the 3D views behave | `js/site.js` and `js/bike.js` |
| The film | replace `media/film.mp4` and `media/film-poster.jpg`, or edit `tools/film.html` and run `python tools/render-film.py` |

To use your own film, save it as `media/film.mp4` (H.264, under 100 MB, which is GitHub's limit per file) and a still as `media/film-poster.jpg`.

If you replace `media/sketch.jpg`, also update `SKETCH` in `js/bike.js`: it is the camera that lines the model up with the drawing.

## Where the content comes from

- Shapes, assembly and production steps: the 3D design.
- Timeline: the saved versions of the 3D Builds project, in Brussels time.
- `media/editor.mp4`: a cut of real screen recordings of the 3D Builds project. If you replace it, also replace `media/editor-poster.jpg` and set the start time of each step (`data-t`, in seconds) in `index.html`.
- `media/city-film.mp4`: the concept film, a visualization, compressed for the web.
- Figures and design decisions: the product documentation and the AIPPD case.
- `data/stress.bin`: simulated landing tests, thinned out for the web and scaled to the load case in the documentation.
- Power and electronics: wire sizes, fuses and layout come from the product documentation. Components were picked for this site from makers' data. An electrical engineer has not checked them.
- The range calculator is a rough estimate made for this website. It is not in the documentation.
- Second design (`data/second.json`, `data/second.bin`): the saved 3D Builds project of 26 December 2026. It holds the part shapes, the disassembly movements and a thinned-out airflow result. Speeds other than 25 km/h are scaled from one simulation, which is accurate to about 20%.

This is a concept. No machine has been built or approved for riding.

## Other people's work

- [three.js](https://threejs.org), MIT license, in `vendor/`
- [Space Grotesk](https://github.com/floriankarsten/space-grotesk) and [IBM Plex Mono](https://github.com/IBM/plex), SIL Open Font License, in `fonts/`
