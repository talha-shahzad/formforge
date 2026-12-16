---
name: FormForge
description: A gym companion laid out like the gym floor, with dark rubber to look around on and one birch platform per screen to act on.
colors:
  bg: "#17191B"
  surface: "#1F2225"
  surface2: "#282C30"
  border: "#2F3438"
  line: "#4A4F55"
  pit: "#101213"
  text: "#F2EFE8"
  muted: "#A7ABB0"
  faint: "#9499A0"
  accent: "#F5C518"
  accentText: "#17191B"
  accentTint: "rgba(245,197,24,0.10)"
  platform: "#DDBE92"
  platformPly-top: "#C19F6E"
  platformPly-middle: "#E9D0AB"
  platformPly-bottom: "#B08E5E"
  onPlatform: "#17191B"
  onPlatformMuted: "#4D3F2B"
  onPlatformDanger: "#8E1B16"
  platformShade: "rgba(23,25,27,0.12)"
  good: "#46C98B"
  warn: "#F28C28"
  warnTint: "rgba(242,140,40,0.12)"
  danger: "#F0554E"
  onDanger: "#17191B"
  blue: "#7FB2E5"
  muscleMain: "#F0412B"
  muscleAssist: "#FF8C1A"
  well: "#101213"
  scrim: "rgba(16,18,19,0.78)"
  figure: "#2F3438"
  figureLine: "#4A4F55"
  stage: "#121416"
  stageFloor: "#1B1E21"
  stageGrid: "#3A3F45"
  stageGridFaint: "#272B2F"
typography:
  title:
    fontFamily: "BarlowCondensed-Bold"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: "42px"
    letterSpacing: "0.4px"
  h1:
    fontFamily: "BarlowCondensed-Bold"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: "28px"
    letterSpacing: "0.3px"
  h2:
    fontFamily: "BarlowCondensed-Bold"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: "28px"
    letterSpacing: "0.3px"
  board:
    fontFamily: "BarlowCondensed-Bold"
    fontSize: "32px"
    fontWeight: 700
    lineHeight: "34px"
    letterSpacing: "0.3px"
  h3:
    fontFamily: "BarlowCondensed-SemiBold"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: "23px"
    letterSpacing: "0.4px"
  body:
    fontFamily: "system-ui"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: "22px"
  small:
    fontFamily: "system-ui"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "18px"
  label:
    fontFamily: "BarlowCondensed-SemiBold"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: "17px"
    letterSpacing: "1px"
  button:
    fontFamily: "BarlowCondensed-Bold"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: "23px"
    letterSpacing: "0.8px"
  num:
    fontFamily: "BarlowCondensed-Bold"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: "28px"
    letterSpacing: "0.2px"
    fontFeature: "tnum"
  numLarge:
    fontFamily: "BarlowCondensed-Bold"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: "42px"
    fontFeature: "tnum"
rounded:
  sm: "3px"
  md: "4px"
  lg: "6px"
  xl: "8px"
  board-top: "6px"
  board-bottom: "1px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  xxl: "32px"
  touch: "48px"
  board-ply: "4px"
components:
  screen:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.text}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: "16px"
  platform:
    backgroundColor: "{colors.platform}"
    textColor: "{colors.onPlatform}"
    rounded: "{rounded.board-top}"
    padding: "16px"
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accentText}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "52px"
  button-primary-on-platform:
    backgroundColor: "{colors.onPlatform}"
    textColor: "{colors.accent}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "52px"
  button-primary-detail:
    backgroundColor: "{colors.onPlatform}"
    textColor: "{colors.accent}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "64px"
  button-secondary:
    textColor: "{colors.text}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "52px"
  button-secondary-on-platform:
    textColor: "{colors.onPlatform}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "52px"
  button-danger:
    textColor: "{colors.danger}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "52px"
  button-small:
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "40px"
  chip:
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "38px"
  chip-active:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accentText}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "38px"
  segments:
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    height: "48px"
  segment-active:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accentText}"
    typography: "{typography.label}"
  pill:
    backgroundColor: "{colors.surface2}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    padding: "3px 7px"
  pill-on-platform:
    backgroundColor: "{colors.platformShade}"
    textColor: "{colors.onPlatform}"
    rounded: "{rounded.sm}"
    padding: "3px 7px"
  link-text:
    textColor: "{colors.accent}"
    typography: "{typography.label}"
    height: "48px"
  link-text-danger:
    textColor: "{colors.danger}"
    typography: "{typography.label}"
    height: "48px"
  search-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "0 14px"
    height: "48px"
  list-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: "10px"
  exercise-tile:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
  stepper:
    textColor: "{colors.onPlatform}"
    typography: "{typography.numLarge}"
    rounded: "{rounded.md}"
    height: "56px"
  tab-bar:
    backgroundColor: "{colors.pit}"
    textColor: "{colors.faint}"
  tab-bar-active:
    backgroundColor: "{colors.pit}"
    textColor: "{colors.accent}"
---

# Design System: FormForge

## Overview

**Creative North Star: "The Platform"**

The app is laid out like a gym floor. Dark rubber is the ground you look around on: the screen background, with slightly lighter mats (cards and list rows) laid on it and one-pixel seams between them. One birch lifting platform per screen is where you act: it is the only light surface, it holds that screen's main action and the numbers that go with it, and it shows three plies of wood along its bottom edge. Zone yellow marks what can be pressed and what is selected. Text is line-white paint on rubber and ink on birch.

The system is dense and plain. Headings, buttons, chips and every number are set in Barlow Condensed capitals; sentences are in the phone's own typeface. Corners are square (3 to 6). Numbers sit in ruled cells of fixed proportion so a column never shifts when its value changes. Machines and exercises are shown by real photographs. Motion is press feedback only.

It refuses the category's near-black screen of identical rounded cards with one neon accent. It must not read as flashy or game-like, cold and corporate, or slow and heavy (these three come from PRODUCT.md and are the owner's words).

**Key Characteristics:**
- One light birch platform on a dark rubber screen; everything else is ground.
- Yellow is reserved for pressable and selected. Counts are white, tags are flat grey patches, done is green.
- Condensed capitals for anything you scan; system face for anything you read.
- Numbers in ruled, fixed-proportion cells with tabular figures.
- Real photos at their own 3:2 shape; nothing drawn or generated stands in for a machine.
- No shadows, no gradients, no entrance animation.

### Verified scope and known gaps

- Derived from the shipped code (`src/theme.ts`, `src/components/ui.tsx`, the shared components and screens) and 31 Android captures at 1080 x 2340 in `.impeccable/review/`. The finish review ended in ship, scoped to Android phone.
- **iPhone is unrendered and unreviewed** by the owner's decision. Every iPhone statement here (the press dim, the 44pt note, the page sheet) is what the code asks for, not what was seen.
- **Not reviewed:** the gym reminder screens (added after the review), the exercise and machine pickers, and scan results.
- **Ceiling items not taken:** lists as one continuous mat with one-pixel seams (lists are separate bordered cards today); a floor-marking device beyond yellow fills; raster wood grain (the platform is flat colour, because no image generation was used).

### Where the code differs from the direction contract

These are recorded as the code stands. None is a rule to copy.

- `theme.ts` says nothing else hard-codes a colour. In fact the press ripple `rgba(242,239,232,0.10)` is written out in eight screen and component files (the shared ripples in `ui.tsx` use 0.14 and 0.16), and the 3D viewer (`FormPlayer.tsx`, `form3d/Equipment.ts`, `form3d/Stage.ts`) and `MachineIllustration.tsx` carry their own literal colours.
- `MachineIllustration.tsx` (drawn machine pictures) is still imported by `MachineThumb.tsx` and `machine/[id].tsx`. The product rule is real photos over drawn stand-ins; where it still renders was not traced in this pass.
- The contract says corners are 3 to 6. `radius.xl` (8) is defined in the theme and not used by any screen or component.
- `theme.ts` describes a ladder of four display sizes (40, 26, 20, 15). The build also uses 32 (platform title), 30 (stepper value), 24 (stack header title), 22 (set rows and effort cells) and 13 (tags and tab labels).
- `type.h1` and `type.h2` are identical (26/28 bold). H2 differs only on the platform.
- The 48 touch rule holds for chips, segments, text actions, the search field, small buttons (48 high) and the stepper's minus and plus buttons (48 wide by 56 high). The last two were brought up to it after this document was first written.
- The rule that time shown during render comes from state holds on the Workout tab and the Library platform. The Library machine row calls `relativeDays(last)` with no `now`, so it reads the clock during render. The text only changes at midnight, so the visible effect is small.
- `Chip` accepts `tone` values that fill it orange, red, green or blue when active, and `Pill` accepts a `blue` tone. No screen passes these to a chip, and no screen uses blue; the shipped chips are all yellow when active.
- `Pill`'s default tone is named `accent` but paints line white, not yellow.

## Colors

A warm-neutral charcoal ground, one birch surface, one yellow, and three state colours kept well apart from the yellow.

### Primary
- **Zone Yellow** (`accent`): the fill of the main button on rubber, the active chip, the active segment, the active tab; the lettering of the dark button on the platform; text actions on rubber; the border of a selected photo tile; the text cursor. Its text partner is `accentText` (the rubber colour).
- **Zone Yellow Wash** (`accentTint`): the background of a selected row in the gym scan, together with a yellow border.

### Secondary
- **Birch** (`platform`): the platform surface, once per screen at most.
- **Birch plies** (`platformPly-top`, `platformPly-middle`, `platformPly-bottom`): three flat bands, each 4 high, stacked under the platform's content to show the board's edge.
- **Ink** (`onPlatform`): all text, rules, outlines and the primary button block on the platform.
- **Faded Ink** (`onPlatformMuted`): labels and small text on the platform.
- **Ink Red** (`onPlatformDanger`): destructive actions on the platform.
- **Birch Shade** (`platformShade`): the flat patch behind a tag on the platform.

### Tertiary
- **Done Green** (`good`): what is finished or fresh. The 8 x 8 square beside "Trained today" in a machine row; the "In use" tag; fresh muscles on the recovery map.
- **Caution Orange** (`warn`, with `warnTint`): warning boxes (1px orange border on an orange wash) and recovering muscles. Kept far from yellow so a caution never reads as a button.
- **Danger Red** (`danger`, with `onDanger`): destructive buttons and text actions on rubber; fatigued muscles.
- **Muscle Red and Muscle Orange** (`muscleMain`, `muscleAssist`): on the muscles-worked map only, the muscles doing most of the work and those assisting.
- **Blue** (`blue`): defined, offered as a tag and chip tone, used by no screen.

### Neutral
- **Rubber** (`bg`): the screen ground, sheets, the stack header.
- **Mat** (`surface`): cards, list rows, photo tiles, the search field.
- **Control on a mat** (`surface2`): the tag patch on rubber.
- **Seam** (`border`): the 1px edge of mats, dividers and cell rules on rubber, the tab bar's top edge.
- **Control Line** (`line`): the 1.5px outline of something you can press (chips, segments, secondary buttons) and the search field's edge.
- **Pit** (`pit`, `well`): below the floor. The tab bar, and the backing behind a photo while it loads.
- **Line White** (`text`): text on rubber, and counts.
- **Muted and Faint** (`muted`, `faint`): secondary text and labels; inactive tabs, placeholders and row chevrons.
- **Scrim** (`scrim`): label backing laid over a photo or the 3D view.
- **Figure** (`figure`, `figureLine`): the resting body silhouette and its outline in the muscle maps.
- **Stage** (`stage`, `stageFloor`, `stageGrid`, `stageGridFaint`): the 3D viewer's backdrop, floor disc and grid lines.

### Named Rules
**The Yellow Means Press Rule.** Yellow marks only what can be pressed or what is selected. A tag is never yellow, a count is never yellow, a heading is never yellow. Counts are line white; done is green.

**The One Platform Rule.** At most one birch platform per screen, holding that screen's main action. A second light surface on the same screen breaks the system.

**The Ink On Birch Rule.** Inside the platform nothing is line white or grey: text is ink, small text is faded ink, rules are 2px ink, the primary button is an ink block with yellow lettering, and destructive text is ink red. The shared text and button components switch by themselves when placed inside `Platform`.

## Typography

**Display Font:** Barlow Condensed, bundled in two weights as separate families so Android picks the right file: `BarlowCondensed-SemiBold` and `BarlowCondensed-Bold` (SIL OFL 1.1). If the files fail to load the app still opens in the system face.
**Body Font:** the platform's system face (Roboto on the reviewed Android build).

**Character:** tall condensed capitals, like lettering painted on equipment, for everything scanned at arm's length; the phone's own face for sentences. Rank comes from weight and capitals more than from size.

### Hierarchy
- **Title** (Bold, 40/42, +0.4, capitals): the name of a tab, top left, once per tab screen.
- **Board** (Bold, 32/34, capitals): H2 when it sits on the platform. The platform's title is the screen's largest lettering after the page title.
- **H1 / H2** (Bold, 26/28, +0.3, capitals): section headings on rubber. Stack screens show their name in the navigation header instead (Bold, 24).
- **H3** (SemiBold, 20/23, +0.4, capitals): the name in a list row, a card's heading, empty states.
- **Button** (Bold, 20/23, +0.8, capitals): button titles. The small button uses 15/17, +0.9.
- **Num** (Bold, 26/28, tabular figures, capitals): weights, counts and times in cells. Set rows use it at 22/26.
- **Num Large** (Bold, 40/42, tabular figures): defined for large numerals; the stepper value uses it at 30/34.
- **Label** (SemiBold, 15/17, +1, capitals, muted): names a field or a cell; chip, segment and text-action lettering; the note beside a title. Tags use it at 13/15, +0.7. Tab labels are SemiBold 13, +0.7, capitals.
- **Body** (system, 15/22): descriptions, steps, cues.
- **Small** (system, 13/18, muted): the qualifying line under a name, hints.

### Named Rules
**The Name Leads Rule.** No small label sits above a heading. In a row the name comes first and the qualifying line sits beneath it. This does not ban field and cell labels: a `Label` above a stepper or above a number in a ruled cell names that value and is the system's own device.

**The Every Number Rule.** Every weight, count and time is Barlow Condensed Bold with tabular figures, so digits hold their columns.

**The Tab Labels Hold Rule.** Tab bar labels do not scale with the system text size, because five labels share the screen's width. Everything else scales; the build was captured at 130% text on Library, Workout and the builder.

## Layout

- **Model:** one scrolling column per screen with a 16 side gutter (`space.lg`). Tabs draw their own large title 12 below the status bar; a strip of ground (`Screen shield`) covers the status bar so scrolled content never shows behind the clock. Stack screens use the navigation header on rubber with no shadow and a back arrow with no label.
- **Order on a tab:** title with an optional white count and muted unit beside it, then the view switch, the search field, a horizontal row of filter chips, then the platform, then the list.
- **Spacing scale:** 4, 8, 12, 16, 24, 32. Lists also use a 10 gap between row cards and 10 row padding; mats use 16 padding; the platform uses 16 padding with a 12 gap between its parts.
- **Touch:** anything pressable has a real 48 height. Chips are drawn 38 high inside a 48-high slot; `ChipRow` wraps chips with an 8 column gap and no row gap, because the slots already leave 10 between rows. Segments and the search field are 48 high. Text actions are 48 high. Buttons are 52 high (64 with a second line).
- **Photo grid:** exercise tiles sit two to a row with an 8 gap; a lone last tile keeps its half width. List rows carry a thumbnail on the left (108 x 76 in the Library, 84 x 56 in "other ways" rows), then name and qualifying lines.
- **Numbers:** `Cells` lays numbers in a row of ruled columns with set width shares (the Library platform uses 0.7, 1.3, 1.5), each a label over a value. A value shrinks to 70% before it would wrap.
- **Action rows:** a destructive text action never sits beside another action. They go to opposite ends of the row, or on separate rows (in a logged-sets card, Open is on the heading row and each Delete is on its own set row).
- **Responsive:** phone portrait only in the reviewed build; widths are flexible, with no breakpoints.

## Elevation & Depth

Flat. There are no shadows and no elevation anywhere in the interface (the only shadow in the code is the figure's ground shadow inside the 3D scene). Depth is three tones of the same charcoal plus the pit: pit below the floor (tab bar, photo backing), rubber as the ground, mats one step lighter with a 1px seam, controls one step lighter again. The platform reads as raised only by being light and by the three ply bands along its bottom edge.

### Named Rules
**The No Shadow Rule.** Surfaces are told apart by tone and a 1px seam, never by a shadow, glow or gradient.

## Shapes

Floor markings are square. Tags have 3 corners; buttons, chips, segments, steppers and thumbnails have 4; mats, list rows, photo tiles and the search field have 6. Nothing is a pill or a circle. The platform is a sawn board: 6 on its top corners, 1 on its bottom corners, clipped so the ply bands end flush.

Line weights carry meaning. A 1px seam (`border`) edges things you look at. A 1.5px line (`line`) outlines things you press on rubber. A 2px ink line rules and outlines everything on the platform. A tag has no outline at all, because here an outline means "press me".

## Components

### Platform
The lifting platform, and the system's signature. A birch block with ink content, 16 padding and a 12 gap, ending in three 4-high ply bands. It carries a title in Board type, optionally a muted-ink status label at the far end of the title row, then cells, steppers or body text, then one primary button. On the Library it shows either "No workout running" with two full-width buttons, or the running workout with three cells and a "Log next set" button whose second line names the exercise. On the exercise page it carries the set logger. On Recovery it carries "Ready to train".

### Buttons
- **Shape:** 4 corners, 1.5px border, 52 high, 16 side padding, title centred on one line.
- **Primary on rubber:** yellow block, rubber-coloured lettering.
- **Primary on the platform:** ink block, yellow lettering.
- **Secondary:** transparent with a 1.5px outline (`line` on rubber, ink on the platform) and white or ink lettering. **Ghost:** the same with the fainter `border` outline.
- **Danger:** transparent, red outline and lettering (ink red on the platform).
- **Arrow:** `arrow` pushes the title left and ends the button with a 22 forward arrow, for an action that takes you somewhere.
- **Detail:** `detail` adds a second line in Label type under the title, in the same colour, and makes the button 64 high. Used for what the action applies to, such as an exercise name.
- **Small:** 48 high like every button, 12 side padding, Label-sized title. Small means quieter lettering, not a smaller target.
- **States:** pressed is a native ripple on Android plus 78% opacity; disabled is 40% opacity; loading replaces the content with a spinner in the lettering colour.

### Chips
- **Style:** 38 high in a 48 slot, 4 corners, 1.5px `line` outline, transparent, white Label lettering, 14 side padding.
- **State:** active is filled yellow with rubber-coloured lettering. Pressed is 75% opacity plus ripple.
- Used for filters and for a choice among several (exercise variations, equipment).

### Segments
A switch between views of the same screen. A 48-high outlined box (1.5px `line`, 4 corners) split into equal joined cells by 1.5px rules; the current cell is filled yellow with rubber-coloured lettering.

### Pill (tag)
A small fact about what it sits beside. A flat patch (`surface2` on rubber, birch shade on the platform), 3 corners, no outline, 3 x 7 padding, Label lettering at 13. Never yellow and not pressable. Tones in use are white, muted grey and green.

### LinkText (text action)
Label lettering in a 48-high target, for an action inside a card or beside a heading (Swap, Open, Change, See all). Yellow on rubber; ink and underlined on the platform; red when destructive. Pressed is 60% opacity.

### Cards / Containers
- **Card (mat):** `surface`, 6 corners, 1px `border` seam, 16 padding. Flat.
- **List row:** the same mat with 10 padding (8 for "other ways" rows, which also end in a faint chevron), a photo thumbnail with 4 corners, then H3 name, Small qualifying line, and a faint Small count. Pressed is ripple plus 82% opacity.
- **Exercise tile:** a mat with a 1.5px seam, a 3:2 photo filling its top, and a caption of a white Label name (two lines) over a Small note. Selected tiles take a yellow border.
- **Warning box:** 1px orange border on the orange wash, 6 corners, 12 padding.
- **Sheet:** a full-height rubber sheet that slides up for pickers and the swap list, padded clear of the system bars.

### Inputs / Fields
- **Search field:** 48 high, `surface`, 1px `line` edge, 6 corners, a faint search icon, system 15 text, yellow cursor, and a clear button when filled.
- **Stepper:** always on the platform. A Label above (with its unit after a middle dot, as in "Weight · kg"), then a 56-high cell with a 2px ink outline and 4 corners: an ink step button (48 wide, birch-coloured minus or plus) at each end and the value between them in ink numerals at 30, editable by typing.
- **Effort cells:** five joined cells, 48 high, 2px ink outline and rules, numerals at 22. The chosen cell is an ink block with a yellow numeral.
- **Text input on the platform** (gym name): 48 high, 2px ink outline, 4 corners, ink text.

### Cells
Numbers in a ruled row: rules above and below and between columns (1px `border` on rubber, 2px ink on the platform), each column a Label over a Num.

### Set rows
Logged sets are ruled rows inside a mat: a muted row number, the set in Num at 22 ("20 reps", or weight × reps), the time as a Label, and Delete at the far end in red. A set with no weight reads as reps only.

### Navigation
- **Tab bar:** five tabs on the pit colour with a `border` top edge. Icons are outlined at rest and filled when open; the open tab's icon and label are yellow, the rest faint. Labels are SemiBold 13 capitals and do not scale.
- **Stack header:** rubber, no shadow, white Bold 24 title in capitals, a back arrow with no label.

### Media
- **Photos:** real photographs only (free-exercise-db, public domain; one CC BY-SA 4.0 machine photo whose credit the app shows). Shown at their 3:2 shape on the `well` backing. No generated images.
- **Start and finish:** the exercise photo alternates between its start and finish positions on Auto. This is content, the demonstration itself. It holds on Start and changes with a cut when the phone is set to remove animations.
- **Muscle maps:** a front and back silhouette (`figure`, `figureLine`) with FRONT and BACK labels beneath. Recovery fills muscles green, orange or red with a square-swatch legend; muscles worked fills main and assisting muscles in muscle red and muscle orange.

### Behaviour that belongs to the system
- **Motion:** press feedback only. Native ripple on Android, an opacity dim on iPhone. No entrance animation, no transitions between states.
- **Dates:** relative dates count calendar days, so a set logged late last night reads "yesterday".
- **Zero weight:** a set with no weight reads as reps only, and a one-rep-max estimate is never shown for zero weight.
- **Time in render:** elapsed time comes from state refreshed on an interval, never from a bare `Date.now()` during render (the React Compiler would cache it).

## Do's and Don'ts

### Do:
- **Do** take every colour and type style from `src/theme.ts`, and build screens from the parts in `src/components/ui.tsx`.
- **Do** put a screen's main action on the platform, and let `Platform` switch its children to ink by placing the shared text and button components inside it.
- **Do** use yellow only for what can be pressed or is selected; show counts in line white and finished things in green.
- **Do** set every number in `Num` or `Cells` so figures are tabular and columns hold still.
- **Do** lead a row with the name and put the qualifying line beneath it.
- **Do** give every pressable thing a real 48 height: chips in their slot, wrapping chips in `ChipRow`, text actions through `LinkText`.
- **Do** put a destructive text action at the opposite end of the row from any other action, or on its own row.
- **Do** show machines and exercises with their real photos at 3:2, and say plainly when a photo or 3D model is missing.
- **Do** keep corners between 3 and 6 and tell surfaces apart by tone and a 1px seam.
- **Do** pass `now` from state to anything that shows elapsed or relative time.

### Don't:
- **Don't** put a second platform, or any other light surface, on a screen.
- **Don't** make a tag yellow, give a tag an outline, or colour a count yellow.
- **Don't** put a small label above a heading. (Field and cell labels above a value are fine.)
- **Don't** use white or grey text, 1px grey rules, or a yellow button block on the platform.
- **Don't** add shadows, glows, gradients, pills or circles.
- **Don't** add entrance animation, transitions or decorative motion; the start and finish photo alternation is the only thing that moves.
- **Don't** scale tab bar labels with system text, and don't stop anything else from scaling.
- **Don't** use drawn or generated pictures in place of a real photo.
- **Don't** add badges, confetti, streak flames or anything game-like, and don't make it read like a banking app or admin dashboard.
- **Don't** show a one-rep-max estimate, or a "0 kg ×" prefix, for a set with no weight.
