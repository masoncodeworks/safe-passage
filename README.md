# Safe Passage

A single-player, first-person rescue game built with JavaScript and WebGL 2. Amina’s last radio signal came from a market in Kisiwa, a fictional port on the East African coast. Find her in the old town and get her to the pier. Once she takes the helm, the chase is yours to stop.

**[Play in your browser](https://last-night-of-dictatorship.musicalchestnut129.chatgpt.site/)** · [Download for offline play](https://github.com/masoncodeworks/safe-passage/releases) · [Watch the 15-second trailer](art/trailer.mp4)

[![Safe Passage cover art showing the port of Kisiwa at sunset](art/cover.webp)](https://last-night-of-dictatorship.musicalchestnut129.chatgpt.site/)

## Play

**Online** — Open the game in a browser that supports WebGL 2. Select **Story** for more aim assistance or **Veteran** for a tougher fight. Choose **Start mission** and look for the radio by the market arch.

**Offline on desktop** — In [Releases](https://github.com/masoncodeworks/safe-passage/releases), expand **Assets**, download **Safe-Passage.html** and open it in Chrome or Edge. The file includes the game, graphics, audio and trailer. The source archives are for development.

The campaign has seven objectives and six checkpoints. The game saves progress and personal best times in your browser when local storage is available. Online and offline play have separate saves.

## One decision changes the escape

The pier loses power. Restoring either relay opens the next objective and gives you one upgrade for the rest of the mission.

| Route | Upgrade | Advantage |
| --- | --- | --- |
| Western pump house | Armor | Maximum health rises from 150 to 225. |
| Eastern crane lane | Drum magazine | Capacity rises from 36 to 60 rounds, with a faster reload. |

The two routes converge at the sea gate. Your choice carries through the final three waves of patrol boats.

## Controls

| Action | Keyboard and mouse |
| --- | --- |
| Move and look | W A S D to move, mouse or arrow keys to look |
| Fire and zoom | Left click to fire, right click or Z to zoom |
| Aim and fire with assistance | Hold J |
| Interact and reload | E to interact, R to reload |
| Sprint and crouch | Shift to sprint, C to crouch |
| Jump and recenter | Space to jump, Q to level the view |
| Pause and mute | P to pause, M to mute |

**On a phone** — Turn the screen sideways. Use the left stick to move, drag on the right to look and hold the large crosshair to fire.

## How it works

- **Simulation.** [The game loop](js/app.js) advances gameplay in fixed 1/60-second steps. The renderer can reduce its resolution when frames slow down while keeping the interface sharp.
- **Navigation.** [Mission logic](js/mission.js) checks for a direct path before searching a grid for a route around obstacles. Opening the sea gate invalidates the cached grid so Amina can follow you through it.
- **Graphics.** [The harbor generator](js/harbor.js) builds the district geometry and collision shapes. [The WebGL renderer](js/render.js) draws the harbor, moving water and a sun shadow map. Characters use layered 2D artwork in the 3D world.
- **Presentation.** [The overlay](js/hud.js) draws the compass and objectives. [The audio mixer](js/audio.js) combines sound samples, synthesized effects and music. [The trailer sequence](js/reel.js) can run in the game engine if video playback fails.

## Run the source locally

From the repository folder, start a local web server with Python 3.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Visit [http://127.0.0.1:8000](http://127.0.0.1:8000). Stop the server with Ctrl+C. On Windows, use `py` in place of `python` if needed.

### Test and build

Use Node.js 18 or newer. Both commands use only built-in modules.

```sh
node tests/run.cjs
node standalone.cjs
```

[The tests](tests/run.cjs) simulate 28 campaign runs across both routes and difficulty levels, starting fresh and from each checkpoint. They also check failure handling, older saves, gate locks and touch assistance. Rendering and sound need a separate browser check.

[The build script](standalone.cjs) packages the project into a single offline file called `Safe-Passage.html`.

## Credits

Game concept and direction by [masoncodeworks](https://github.com/masoncodeworks). The project used AI assistance for programming, artwork and audio.

Font licenses are included for [Barlow](art/barlow-LICENSE.txt), [Barlow Condensed](art/barlow-condensed-LICENSE.txt) and [IBM Plex Mono](art/ibm-plex-mono-LICENSE.txt).
