# Highform™

An interactive film about cannabis culture by Nolstan Kumwenda. The 40-second reel runs in the browser. The reference clip informed the framing, oversized type, limited palette and shifts between light and dark.

Use the [customizable build prompt](PROMPT.md) to recreate Highform or adapt the five scenes to another subject. It includes a complete coffee film example.

## Run locally

Use Node 20.19+ or 22.12+ and npm.

```sh
npm ci
npm run dev
```

Run `npm run build` to produce the static site in `dist/`. Use `npm run preview` to review that build locally. Serve the folder at the web root over HTTP or HTTPS. All media, type and scripts are local.

## Controls

- Scroll, swipe or drag the bottom progress line to scrub the film. Scrolling interrupts playback.
- Select **Play film** or press Space to play and pause.
- Click or tap the opening flower to inspect it. Move the pointer to reposition the lens. Click again or press Escape to close it.
- Use **Menu** to select a scene. **The exhale** plays the last sequence from the reach. With reduced motion enabled, the menu seeks to a still instead.
- Use the arrow keys or Page Up and Page Down to step between shots. Home and End jump to the opening and the final signature.
- The final composition stays visible until the visitor moves away. **Replay film** starts another screening.

## Implementation

The project uses Vite, plain JavaScript and Three.js. A single animation loop maps native scroll position, keyboard input, the range control and playback to seconds. The reversible scene functions read that time. The separate ambient clock keeps pollen and smoke alive while the scroll position is held.

| Time | Shot | Camera and artwork |
| --- | --- | --- |
| 0–5.6 s | The flower | A macro push through a relief-mapped flower and instanced plant fragments |
| 5.6–13.1 s | The plant | An orbit through multiple depths of leaves, backlight and pollen |
| 13.1–22.1 s | Roots & rhythm | An editorial portrait followed by a rotating record with procedural grooves |
| 22.1–27.2 s | The ritual | A match cut to glowing ash and a pullback along the hand-rolled leaf as smoke curls upward |
| 27.2–40 s | The exhale | A hand closes around the roll, the camera moves in, a close-up shows the draw, and drifting smoke gathers into the signature |

The treatment combines generated photographic plates with real-time geometry. One tapered mesh carries both the cracked ember and the folded wrapper. Two streams of smoke rise from the burn line. The thumb and index finger rotate separately as they close on the roll. In the next shot, the exhale tracks the lips through the camera push. The cloud gathers into a signature using particles sampled from the smoke lettering.

- `src/time.js` contains scene timings and interpolation functions.
- `src/main.js` coordinates input, playback, resizing and motion preferences.
- `src/layout.js` controls the HTML typography, close-up, transitions and fallback.
- `src/stage.js` manages WebGL, texture loading and adaptive resolution.
- `src/scenes/` contains the botanical, vinyl, hand, ember and smoke sequences.
- [Media notes and generation prompts](docs/assets.md) list the original assets and their locations.

WebGL 2 enables the full camera and particle effects. Without it, layered HTML and CSS handle the botanical scenes, record and lettering. A silent rendered version of the ritual follows the same timeline. Reduced motion replaces scroll flights with still compositions. Explicit playback remains available.
