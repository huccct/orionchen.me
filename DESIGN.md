# Design — Orion Chen

## Direction

Visitors arrive at Orion’s personal computer in a small apartment overlooking a
rainy city. Both Chinese (`/`) and English (`/en`) start here. The workstation
reappears in pixel art across the site. The CRT opens a terminal with its own
reader. Direct navigation opens the same content as standalone pages.

## Color and type

Start in dark mode and remember the visitor’s preference. The room follows the
theme. The terminal and its reader stay dark. Shiki uses the high-contrast
syntax palette that matches the reading surface.

| Role         | Dark      | Light     |
| ------------ | --------- | --------- |
| Background   | `#091310` | `#f5f5eb` |
| Surface      | `#101f19` | `#eef0e5` |
| Title        | `#edf6ea` | `#14251c` |
| Body         | `#d7e5dc` | `#263930` |
| Summary      | `#b4c9bc` | `#445a50` |
| Metadata     | `#90aa9b` | `#556c60` |
| Border       | `#274039` | `#c6d3c6` |
| Green accent | `#87edab` | `#086141` |
| Amber accent | `#efbd7b` | `#895012` |

Use Geist Mono for headings, navigation, commands and metadata with PingFang SC
and Microsoft YaHei for Chinese. Set prose in Geist Sans. Keep archives within
1144px including gutters, profiles within 660px and article text within 42rem.
Give the article outline its own space beside the text.

## Navigation

Orion’s handwritten signature and pixel rabbit open Profile from the room and
return to the room elsewhere. Keep Writing, Knowledge Maps, Works, Reading,
theme and language controls visible. Topic pages highlight Writing. Language
switches preserve the current page where possible and fall back to the relevant
index. Keep keyboard focus visible and touch targets easy to reach.

From the room, section links move through the CRT glass over 740ms before
opening the page. Skip the transition when paused or reduced motion is enabled.
On standalone pages the fixed `orion@home:~<path>` prompt opens `/#terminal`
or `/en#terminal`. The back link and Esc return to the parent folder or the room.
Give active fields and dialogs priority. Keep About, Guestbook, RSS, social
links and email in the footer.

## Apartment and terminal

Three.js renders a workstation with a worn chair. A bookcase and tape deck flank
the desk on the left, with an unmade bed beneath a star chart on the right.
Rain refracts the city lights on the glass. Approach desk brings the CRT and
keyboard into close-up. View room pulls the camera back. Drag to orbit the desk
and use Reset view to return. The camera projects native HTML buttons onto the
equipment, keeping text sharp and keyboard focus visible.

Landscape and portrait WebP frames in `public/images/matrix/` come directly from
the resting Three.js camera. Use them during loading, when WebGL 2 is unavailable
or after context loss. Keep day and night variants for both lamp settings.
Portrait framing widens to include the room while keeping the CRT legible. The
fallback uses the same still at different scales for the two camera positions.

Click the glass or keyboard, or press Enter, to open the terminal. It fills the
viewport on phones. Offer the latest three articles in the current language,
section links and an allowlisted prompt. Input never runs shell code.

- `help` lists commands and `whoami` introduces Orion.
- `blog` lists recent posts, `open 1` reads the first and `ls --all` opens Writing.
- `works`, `reading`, `map`, `about` and `guestbook` open their sections.
- `classic` links to Profile and `rabbit` links to Vibe.
- `day`, `night` and `lamp` adjust lighting. `matrix` toggles code rain and returns to the desk.
- `clear` clears the transcript, Up recalls the last command and `exit` closes the terminal.

The same-origin reader hides the site header, footer and status bar. Visitors
can expand the reader on desktop or open a separate tab. Esc handles search
and the mobile outline first. Subsequent presses leave the reader, then close
the terminal and restore focus to the CRT.

Use M for code rain, L for the lamp and P to pause motion. Keep the physical
monitor controls usable. Rain audio is opt-in. Hidden tabs suspend motion and
sound. Reduced motion skips transitions and displays the full wake-up message
immediately.

## Archives and profiles

Pair the localized section title and green cursor with a 216 × 80 pixel desk
illustration. Change the CRT icon by section and keep the amber lamp, rabbit,
steaming coffee and city. Move the description below on mobile. Code streams
drift along the outer margins on a 32-second cycle and disappear at 1140px
and below. Pause steam and streams with the footer control, in hidden tabs and
under reduced motion. Keep article and work detail backgrounds plain.

### Writing

Group posts by year with small amber labels. Show authored summaries, dates,
linked topics and the first available local illustration. Leave text-only posts
without a cover. The sidebar lists topic counts, books and RSS. Stack it below
the posts on narrow screens and preserve pagination.

Press `/` to search titles, summaries and tags in the current language. Enter
opens the first result. Esc clears the query, restoring the original page and
year groups, then releases focus on the next press. Articles include an archive
link, MDX filename, topics, date, reading time, progress and adjacent posts.
Highlight the current section in a sticky outline that starts collapsed below
64rem.

### Works, Reading and Profile

Works pairs a preview with metadata in each numbered row. Stack them below
640px. Offer filters when multiple kinds of work are available. Reading pairs
uncropped local covers with recommendations and direct links in two columns,
falling back to one on narrow screens. Record sources in
`public/images/books/sources.json`.

Profiles at `/classic` and `/en/classic` introduce Orion with personal links and
recent writing. Profile and About feature two of six real Vibe captures with
direct play links. Keep their full 1280 × 720 composition and stack on mobile.
Session storage excludes the previous pair on refresh.

## Knowledge Maps

Use linked rows with a folder path, topic title, learning goal and theme-aware
preview. Anatomy uses an illustrated plate. When English topics are unavailable,
label the Chinese originals clearly.

### Map workspace

NestJS and React share a full-viewport workspace. Hide the site header and
footer, keep a return link to the index and provide theme controls. Place the
root between colored domains, with curved connectors to expandable groups
and clickable concepts. A compact toolbar switches between the map, prediction
experiments and understanding checks. Keep reference prose in the book panel.

Drag, scroll or use the arrow keys to pan. Zoom with controls, modifier-wheel
or `+` and `-`. Use `0` to fit the map and offer an actual-size control. Opening
the right inspector preserves zoom. It contains explanations, related concepts,
optional code and official documentation. Closing it restores focus to the last
selected node or the canvas.

Below 640px, center the map at 65% zoom. Keep the pan and zoom controls, a
theme-aware grouped concept locator with a bounded scrollable list and a
scrollable overlay inspector. Future topics can adapt the method in
[the authoring guide](docs/visual-learning.md) to other layouts.

### React learning extension

The React experiment pairs prediction controls with a four-stage timeline.
Show calculated and committed values separately. Stack columns at 760px and
below. Preserve keyboard controls, theme switching and the index return. See
[the React surface contract](docs/surfaces/react-learning.md).

### Expanded learning curricula

Organize each map as topic → domain → group → concept. Domains and groups
start collapsed and expand independently. Calculate geometry from visible
content and balance it on both sides of the root. Avoid fixed branch counts
and leaf coordinates. Search filters the locator. Choosing a concept opens
its domain and group.

The inspector identifies the level and indicates whether an experiment is
available. Show code disclosures only for useful snippets. The source-derived
[curriculum outline](docs/learning-curriculum.md) records current coverage.
