# Build a cinematic, scroll-controlled website

Copy the first block into a coding agent. Keep the settings to recreate Highform, or edit the values between `BEGIN SETTINGS` and `END SETTINGS` for your own project. The [coffee example](#a-coffee-film-example) shows how to change the whole story.

If you have this repository, give the agent access to [the reference clip](canabisinspo.mp4), [the artwork](public/images/) and [the asset prompts](docs/assets.md). The brief also works on its own.

## Copy this prompt

```text
Build and test a complete, responsive portfolio website that visitors can
explore by scrolling or watch as a continuous short film. Implement it in
the working directory and deliver runnable source code.

BEGIN SETTINGS
brand = "Highform™"
creator = "Nolstan Kumwenda"
headline = "CANNABIS"
intro = "A visual study of cannabis culture."
seal_text = "CANNABIS CULTURE"
emblem = "Seven-blade cannabis leaf"
audience = "Visitors exploring a creative developer’s portfolio"
reference = "canabisinspo.mp4, if supplied"
palette = "Paper #efeee7, ink #11120f, accent #ff4821, backlight #a8bb56"
fonts = "Anton for display, Instrument Sans for interface and captions"
duration_seconds = 40
sound = "Silent"

chapter_names = ["The flower", "The plant", "Roots & rhythm", "The ritual", "The exhale"]
hero = "A floating cannabis flower with copper pistils and tiny loose fragments"
detail = "A seven-blade fan leaf in a canopy of overlapping leaves and pollen"
detail_caption = "One silhouette. Seven serrated blades."
portrait = "Monochrome side profile of a listener with locs and round sunglasses"
culture_caption = "In the grooves of a record. In the air above the crowd."
transition = "A spinning vinyl record. Match its orange center label to a glowing ember."
object = "A hand-rolled blunt with a textured brown wrapper and glowing ash"
action = "A large hand reaches from the upper right, pinches the blunt and brings it toward the lens. Cut to an adult’s lips drawing on it as the ember brightens."
reveal = "An exhaled cloud of silver smoke curls into letters against black"
signature = "MADE BY {creator}"
END SETTINGS

Use these settings throughout the page, including metadata, navigation,
artwork, captions, accessible labels and credits. Substitute the creator’s
name in the signature and display it in uppercase. Preserve exact spelling.
When the subject changes, adapt any remaining imagery and copy to that
subject. Keep the five narrative roles and their visual connections.

First inspect the project, dependencies, available media and any supplied
reference. Study the framing, light, type and cuts. Plan the camera path
and the visual connection between each pair of shots, then build the site.

ART DIRECTION

Compose one full-screen stage. Start with warm, lightly grained paper,
oversized condensed lettering, one sharply detailed subject and a soft
ground shadow. Alternate bright editorial compositions with dark close-ups.
Use depth, directional light, restrained color and realistic materials.
Avoid stock landing-page sections, product grids and decorative glass panels.

Place the brand and emblem at top left and Menu at top right. Along the
bottom, place a chapter counter and draggable progress line on the left,
a scroll or continue cue in the center, and Play film plus fullscreen on
the right. Keep controls legible over every shot. Start paused on the
opening composition. For Silent, omit all audio files, code and controls
related to sound. If a soundtrack is requested, use the supplied licensed
track and make sound opt-in.

SHOT LIST

All times below refer to the 40-second version. Multiply every cue by
duration_seconds / 40. For fallback clips, map the fraction of each shot
completed to the same fraction of its source clip.

1. Opening, 0–5.6 s. Fit the headline across about 92% of the viewport.
   Float the hero in front of it with subtle pointer parallax. Add the
   intro at lower left and a tilted accent seal with the emblem, seal_text
   and creator at lower right. Let a click or tap magnify the actual surface
   detail. Push through the subject as the type moves behind it.

2. Detail, 5.6–13.1 s. Emerge into a dark environment. Orbit the detail
   against a circular backlight with foreground and background layers moving
   at different speeds. Place the chapter title and detail_caption in clear
   space. Carry the circle into the next shot.

3. Culture, 13.1–22.1 s. Cut to the portrait on paper against an accent
   disc. Pair it with the chapter title and culture_caption. Bring the
   transition object into the foreground, rotate it toward the camera and
   push into its defining shape. Match its position and size across the cut.

4. Ritual, 22.1–27.2 s. Start extremely close on the matched detail of
   the object. Pull back and orbit to reveal its shape and surface in
   raking light. Settle the object into position for the action.

5. Finale, 27.2 s to the end. Perform the action. Animate the approach,
   contact and lift separately. Keep fingers in contact with the object
   once grasped. Cut to the close-up near 31 s. Start the reveal near
   33 s. Guide drifting particles toward points sampled from a mask of the
   signature. Gradually reduce turbulence so the material itself forms
   readable letters by 38 s. Hold the completed signature indefinitely
   until the visitor scrolls, replays or returns to the start.

IMPLEMENTATION

- Reuse the existing stack. For a new project use Vite, plain JavaScript,
  CSS and Three.js. Put the settings and timings in a shared configuration.
  Separate input, layout, rendering and scene logic into small modules.
- Layer semantic HTML titles behind a fixed transparent WebGL 2 canvas
  and keep the controls above it.
  Show a lightweight opening poster while the 3D assets load. Use a
  perspective camera, textured geometry, instanced fragments and shaders
  where they improve depth or motion. Use licensed or original local media.
  If supplied, consult docs/assets.md for the Highform image descriptions.
  Regenerate any baked lettering and fallback shots when the brief changes.
- Use one requestAnimationFrame loop and one playhead. Map native scroll
  progress to seconds. Derive each scene from the playhead so seeking in
  either direction reproduces the same shot. Keep ambient drift separate.
  Playback advances from the current position. Scroll, touch or dragging
  the progress line interrupts playback without jumping.
- Open a keyboard-accessible scene index from Menu. Seek to a composed
  frame for each chapter. Selecting the finale plays from the reach
  unless reduced motion is active.
  Support Space for play/pause, arrows for shot changes, Home and End for
  the boundaries, and Escape to dismiss the menu or lens. Include replay.
- On phones, move the opening headline higher, reframe each shot and
  simplify controls. Keep the subject, contact point and signature visible.
  Cap pixel density and reduce render resolution during slow frames.
  With reduced motion, step between still compositions and allow explicit
  playback. Without WebGL, use layered images and a seekable silent clip
  for the action. Expose the final credit as accessible text.

DELIVERY

Run the production build. Test at 390×844, 768×1024 and 1440×900. Check
the opening, every cut in both directions, playback interruption, scene
selection, keyboard controls, replay, reduced motion and the WebGL fallback.
Confirm the signature matches the settings and stays visible. Report what
you tested, any media substitutions, and where to edit the settings.
Include setup, development and production build commands in the README.
```

## A coffee film example

Replace the entire settings block with this version. The spinning record becomes a grinder, the ember becomes a cup, and the steam carries the credit. The shot list scales to 30 seconds.

```text
BEGIN SETTINGS
brand = "First Light"
creator = "Dawn Studio"
headline = "COFFEE"
intro = "From a single bean to the first cup."
seal_text = "SMALL BATCH"
emblem = "A split coffee bean"
audience = "Independent café visitors"
reference = "Use the written art direction"
palette = "Paper #f5eddf, ink #231915, accent #bd4828, backlight #d8ad64"
fonts = "Anton for display, Instrument Sans for interface and captions"
duration_seconds = 30
sound = "Silent"

chapter_names = ["The bean", "The branch", "The roast", "The pour", "First light"]
hero = "One glossy roasted coffee bean surrounded by flakes of chaff"
detail = "Ripe cherries on a branch among backlit coffee leaves"
detail_caption = "The bean begins inside a cherry."
portrait = "A roaster in profile checking the color of the beans"
culture_caption = "A practiced eye catches the change."
transition = "Spin a circular grinder burr and match its rim to a cup seen from above."
object = "A ceramic cup beneath a thin stream of espresso"
action = "A hand lifts the cup by its handle. Cut to the surface as the crema settles."
reveal = "Steam rises from the cup and gathers into pale lettering"
signature = "MADE BY {creator}"
END SETTINGS
```
