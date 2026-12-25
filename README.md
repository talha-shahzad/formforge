<div align="center">

# FormForge

**A gym coach that fits in your pocket and never leaves it.**
Point the camera at a machine and it tells you what it is. A 3D figure shows the movement on that machine, with the working muscles painted on. Log a set in two taps, and it works out your next weight.

Everything runs on the phone: no account, no server, and no photo is ever uploaded.

![Expo SDK 58](https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo&logoColor=white)
![React Native 0.88](https://img.shields.io/badge/React_Native-0.88-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![three.js](https://img.shields.io/badge/three.js-3D_technique-000000?logo=threedotjs&logoColor=white)
![On-device ML](https://img.shields.io/badge/ML-SigLIP_on_device-F5C518)
![Offline](https://img.shields.io/badge/works-offline-46C98B)
![License: MIT](https://img.shields.io/badge/License-MIT-lightgrey)

<br>

[![Download the Android APK](https://img.shields.io/github/v/release/talha-shahzad/formforge?label=Download%20APK&logo=android&logoColor=white&color=F5C518&style=for-the-badge)](https://github.com/talha-shahzad/formforge/releases/latest)

<sub>Android phones · free · installs in a minute ([how](#install-on-android))</sub>

<br>

<img src="docs/screenshots/exercise-3d.png" width="260" alt="Lat pulldown page: grip choices on top, the 3D figure under them with the lats painted red, and the docked bar counting down the rest before set 2 of 3 at 40 kg × 12">
&nbsp;
<img src="docs/screenshots/scan.png" width="260" alt="Scan result: a leg press photo identified as Leg Press at 69%, with Hack Squat and Incline Press Machine as the next guesses">
&nbsp;
<img src="docs/screenshots/recovery.png" width="260" alt="Recovery tab: front and back body map, chest and lats orange for recovering, the rest green for fresh">

</div>

---

## Contents

- [Why it exists](#why-it-exists)
- [Highlights](#highlights)
  - [A 3D figure that shows how to do it](#1-a-3d-figure-that-shows-how-to-do-it)
  - [Machine recognition on the phone](#2-machine-recognition-on-the-phone)
  - [An exercise page you can use with one hand](#3-an-exercise-page-you-can-use-with-one-hand)
  - [Coaching logic, not just a log](#4-coaching-logic-not-just-a-log)
  - [A design system with one idea: the lifting platform](#5-a-design-system-with-one-idea-the-lifting-platform)
- [Screens](#screens)
- [By the numbers](#by-the-numbers)
- [Tech stack and architecture](#tech-stack-and-architecture)
- [Install on Android](#install-on-android)
- [Run it](#run-it)
- [Build the Android APK](#build-the-android-apk)
- [Working on the content](#working-on-the-content)
- [Project layout](#project-layout)
- [Honest limits](#honest-limits)
- [Credits and licences](#credits-and-licences)

---

## Why it exists

Gym apps tend to be either a log for people who already know what they are doing, or a video library for people who don't. FormForge is meant for both, at the moment it matters: **standing at a machine between sets, phone in one hand, with a few seconds of attention.**

- A **beginner** can walk up to an unfamiliar machine, find out what it is, see how the movement goes, set it up, and find a sensible starting weight.
- A **regular lifter** can log a set in two taps, and the next target (weight, reps, rest) is already worked out.

Two rules held throughout: **the media is real** (sourced photos, a real anatomical mesh, measured accuracy, no invented illustrations), and **it has to be fast on a cheap phone** (the test device has 1.5 GB of RAM).

---

## Highlights

### 1. A 3D figure that shows how to do it

<img align="right" src="previews/seated-cable-row.png" width="420" alt="Two renders of the seated cable row: from behind, the lats painted red and the rear delts orange; from the side, the handle pulled to the waist with the cable running to the stack">

For **81 exercises**, a muscular mannequin performs the movement **on a model of the machine itself**:

- **Real anatomy as the base.** The body is the [MakeHuman](https://github.com/makehumancommunity/makehuman) base mesh (CC0), shaped into a muscular adult with MakeHuman's own body-shape targets. A build script cuts its 163 bones down to the 26 the app poses, closes the hands into a grip, and bakes everything into one data file. The phone only poses and draws it.
- **The equipment moves with the body.** Hands close on the bar or handle the way each grip needs, cables run from the hands to the pulleys, lever arms and pads follow the limbs, and **the weight stack rises** as the rep is done.
- **Muscles painted on the skin.** The main movers glow red and the assisting ones orange, matching the 2D muscle map on the same page.
- **A player, not a GIF.** Drag to orbit and tilt, pinch to zoom, jump to front, side or back, slow the rep, pause it, or scrub through it. Each phase is labelled ("Bar to chest").
- **Each grip is its own exercise.** Wide grip, close grip, underhand and V-bar are separate exercises, and the figure re-rigs when you switch between them.
- **Paced for slow phones.** The player draws at most 30 frames a second and waits for each frame to reach the screen before starting the next. On a weak phone it drops frames and stays in step with the controls, rather than lagging behind them.
- **The same scene code runs on a PC.** `src/components/form3d/` is plain three.js, so `scripts/preview-3d.mjs` renders any exercise, angle and moment of the rep in headless Chrome. The pictures in this README were made that way.

Where the library has no exact motion for an exercise, the page says so and leads with the photos. It never passes off a close match as the real movement.

<br clear="right">

### 2. Machine recognition on the phone

Take a photo of a machine and the app names it **without sending the photo anywhere**.

```mermaid
flowchart LR
    P[Photo of one machine] --> C[Centred square, 224 px]
    C --> V["SigLIP vision encoder<br/>8-bit, ~100 MB, in a hidden WebView<br/>(Transformers.js)"]
    V --> E[768-number fingerprint]
    T["62 text embeddings<br/>(built on a PC, shipped in the app)"] --> S{Score}
    E --> S
    U["Photos you taught it<br/>(up to 8 fingerprints per machine)"] --> S
    S --> F[Merge look-alike families] --> R[Best match, its look-alikes, the next two guesses]
```

- **Zero-shot, with no server.** Only the vision half of [SigLIP base](https://huggingface.co/Xenova/siglip-base-patch16-224) runs on the phone. The text half was run once on a PC, over each machine's description, name and aliases, and its 62 embeddings ship in the app. The phone downloads the model once and works offline from then on.
- **It learns your gym.** Tapping the right answer keeps a 768-number fingerprint of that photo (never the photo itself). A later photo that closely matches a fingerprint counts strongly for that machine: one taught photo put its machine first in 10 of 10 trials.
- **It is honest about look-alikes.** Some stations look the same in a photo (a hip abduction and a hip adduction machine, a pec deck and a rear-delt fly, a Smith machine and a power rack), so these are scored as one family. The result shows "looks the same as" next to the match, and asks you to choose rather than pretending to know.
- **Scan a whole gym floor.** A wide photo is cut into 5 overlapping tiles. Confident tiles vote, you confirm the list, and it becomes **My gym**. From then on, the workout builder uses only machines you actually have.

**Measured, not guessed.** Tested on 30 real phone photos of gym equipment and 126 of the app's own exercise photos:

| Model and set-up | Real photos: right first / in top 3 | App photos: right first / in top 3 |
|---|---|---|
| CLIP ViT-B/32, hand-written prompts (before) | 17% / 40% | 10% / 22% |
| SigLIP base, same prompts | 37% / 57% | 30% / 57% |
| **SigLIP base, prompts plus names and aliases (shipped)** | **53% / 83%** | **49% / 77%** |

Thirty photos is a small sample, so treat these figures as rough. `scripts/scan-eval.mjs` reruns the test on any folder of photos.

### 3. An exercise page you can use with one hand

<img align="right" src="docs/screenshots/log-sheet.png" width="250" alt="The log sheet risen over the page: weight and reps steppers, an effort row from 6 to 10, and a full-width Log set button">

The exercise page went through several rounds of redesign. Its layout follows one rule: **what a control changes appears directly under it.**

1. **Choose the exercise** (grip, handle, stance) at the top…
2. …and the **3D figure or the photos** change right under your thumb, with a 3D / Photos switch.
3. Then the **muscles it works**, front and back.
4. Then **what it is and how to do it**: set-up, steps, cues, common mistakes.
5. Then the help sections: *"Something feels wrong"*, *"Too hard / too easy"*, *"Other ways to do it"*, and your history on it.

**The logger is out of the way but always one tap away.** Rather than a big panel in the middle of every page, a birch-coloured bar is docked to the bottom of the screen. It always says what comes next:

> `SET 2 OF 3` · `40 kg × 12`  &nbsp;→&nbsp; after logging: `REST · THEN SET 2 OF 3` · `1:49 · 40 kg × 12`

Pressing it raises the logger as a bottom sheet, with large steppers, an optional effort score and one big **Log set** button. Logging a set closes the sheet, the bar counts the rest down, and a progress line runs along its top edge. The phone buzzes when the rest is over.

<br clear="right">

**Built for first-timers too.**

- A five-question **About you** at first launch (how long you have trained, your goal, where you train, any knees, shoulders or lower back that need care, and how much to show). Under each answer, it says what that answer changes.
- **Simple mode** folds every section into a row you can open, starts on the photos instead of the 3D figure, and hides one-rep-max figures and the effort score.
- A **starting-weight guide**: on an exercise you have never done, it names a light weight, asks how it felt and moves up or down until one is hard but finished.
- **Gym words** explains 23 gym terms in plain language, each used in a sentence. In simple mode the logger says what a rep and a set are, right where you count them.

### 4. Coaching logic, not just a log

| | What it does |
|---|---|
| **Overload autopilot** | Double progression. All sets at the top of the rep range → add weight. Inside the range → add a rep. Below it twice → drop the weight 10%. Three flat sessions → a stall warning. Assisted machines work the other way round. The target holds still while you log today's sets. |
| **Recovery model** | Each set adds fatigue to the exercise's main muscles (full) and assisting muscles (half), which wears off at a rate set for each muscle. The front and back body map shows what is fresh, what is recovering and when each muscle will be ready. |
| **Workout builder** | Scores exercises by recovery, by days since that muscle was last trained and by your chosen focus. It builds from your scanned gym, or from only the equipment you pick: dumbbells only, no equipment, a barbell and bands… Any exercise can be swapped for the same movement done another way. |
| **Programmes, by category** | Two eight-week plans, written into the week planner as ordinary days. **Beginner · gym**: two whole-body machine sessions that take turns, built from the machines your gym has. Under each machine it shows the weight and reps for this week, next week, in a month and week 8, worked out with the autopilot's own rule from what you have logged, and worked out again after every session. **Women · at home**: the floor, a chair and a stair, plus a pair of dumbbells or a kettlebell if you have one (water bottles or a backpack work in their place). More legs, glutes and core, higher reps. Each week sets its own sets, reps and weight: with dumbbells, for example, squats start at 4 kg each hand × 10 and move to 6 kg from week 5, and a harder version replaces an easy one when it has done its job (a one-leg bridge from week 5, walking lunges from week 7). |
| **Week planner** | Each calendar day has its own plan; a day can be drafted from a focus, picked by hand, or copied from last week. |
| **Rest timer** | The rest length depends on the lift and your goal. You can lengthen or shorten it and the app remembers that for each kind of lift. With your permission, it sends a notification when the phone is locked. |
| **Care areas** | Name a knee, shoulder or lower back that needs care, and the exercises that load it most are marked, and left out of drafted workouts. It is a rule of thumb by movement and says it is not medical advice. |
| **Troubleshooting** | For each movement, the things people most often notice, with what to change and where there is one, an easier exercise to move to. There are also hand-written easier-to-harder ladders for 16 movements. |
| **Progress in a sentence** | Each exercise's history opens with one line comparing the latest visit with the one nearest to four weeks earlier, and notes when the weight has been ready to go up for three visits. |

### 5. A design system with one idea: the lifting platform

FormForge doesn't look like a generic fitness template, because every screen uses the same image: **a lifting platform on a gym floor.**

| | |
|---|---|
| **Rubber floor** `#17191B` | The dark ground of every screen. |
| **Line paint** `#F2EFE8` | Text, the colour of a white line painted on the floor. |
| **Zone yellow** `#F5C518` | Only what you can press, or have selected. |
| **Birch platform** `#DDBE92` | Each screen has **one** birch panel, layered at its front edge like plywood. It holds the main action and its numbers. |
| **Muscle red / orange** `#F0412B` `#FF8C1A` | Main and assisting muscles, the same in the 2D map and on the 3D figure. |

- **Type:** headings, buttons and numbers are set in Barlow Condensed capitals; reading text uses the phone's own typeface and follows its text-size setting.
- **Numbers sit in ruled cells** that don't shift when their values change, like a scoreboard.
- **Nearly square corners**, no gradients and no glow. Anything that cost frames on the 1.5 GB test phone was left out.
- **Accessibility built in:** touch targets of at least 48 dp, text that follows the phone's size setting, screen-reader labels on icon-only controls, and a text label next to every colour (red "Main", orange "Assisting"; green, orange and red for recovery).

The system is written down in [`DESIGN.md`](DESIGN.md) (colours, type, components and the rules for using them) and [`PRODUCT.md`](PRODUCT.md) (who the app is for, and what it must never feel like). In code it lives in `src/theme.ts` and `src/components/ui.tsx`, and screens never define their own colours.

---

## Screens

<table>
<tr>
<td align="center"><img src="docs/screenshots/library.png" width="230" alt="Library tab"><br><sub><b>Library</b>: 62 stations with real photos, filters and a workout panel</sub></td>
<td align="center"><img src="docs/screenshots/search.png" width="230" alt="Search results for chest press"><br><sub><b>Search</b> by machine, exercise or muscle</sub></td>
<td align="center"><img src="docs/screenshots/exercise-first-visit.png" width="230" alt="Lat pulldown, first visit"><br><sub><b>First visit</b>: the bar says "Pick a weight"</sub></td>
</tr>
<tr>
<td align="center"><img src="docs/screenshots/muscles.png" width="230" alt="Muscles worked map"><br><sub><b>Muscles worked</b>, main and assisting</sub></td>
<td align="center"><img src="docs/screenshots/log-sheet-rest.png" width="230" alt="Log sheet with rest timer"><br><sub><b>Log sheet</b> with the rest counting down</sub></td>
<td align="center"><img src="docs/screenshots/workout.png" width="230" alt="Workout tab"><br><sub><b>Workout</b>: the session in progress</sub></td>
</tr>
<tr>
<td align="center"><img src="docs/screenshots/library-workout-live.png" width="230" alt="Library with live workout panel"><br><sub>The <b>workout in progress</b> follows you to the Library</sub></td>
<td align="center"><img src="docs/screenshots/setup.png" width="230" alt="About you setup"><br><sub><b>About you</b>: each answer says what it changes</sub></td>
<td align="center"><img src="previews/dumbbell-lateral-raise.png" width="230" alt="3D render of a dumbbell lateral raise"><br><sub>A <b>3D preview</b> rendered on a PC from the same scene code</sub></td>
</tr>
</table>

---

## By the numbers

| | |
|---|---|
| Machines and stations | **62**: 35 strength machines and benches, 7 cardio, 9 free-weight stations, 11 bodyweight and functional |
| Exercises | **718**, each with start and finish photos, steps, level and a muscle map |
| Movements (library by exercise) | **41**, each listing every kind of equipment it can be done with |
| Exercises with the 3D figure | **81** |
| Exercise photos | **1,384**, public domain |
| Exercises with their own set-up instructions | **131**, plus set-up for every station |
| Hand-written code | about **25,000 lines** of TypeScript, not counting generated data |
| Backend | **none** |

---

## Tech stack and architecture

| Layer | Choice |
|---|---|
| App | Expo SDK 58, React Native 0.88 (New Architecture), React 19, React Compiler, TypeScript |
| Navigation | Expo Router (file-based), five tabs plus stack pages, deep links (`formforge://machine/<id>`) |
| 3D | three.js through `@react-three/fiber/native` on `expo-gl`; the scene modules are plain three.js, so they also render on a PC |
| On-device ML | SigLIP base vision encoder (8-bit) through Transformers.js in a hidden `react-native-webview`, talking to the app over `postMessage` |
| Storage | `expo-sqlite`, one local database; nothing leaves the phone |
| Graphics | `react-native-svg` for the muscle and recovery maps, `expo-image` for photos |
| Device | `expo-haptics` (rest-over buzz), `expo-notifications` (gym reminder and rest alert, scheduled on the phone) |

```mermaid
flowchart TB
    subgraph PC["On a PC, at build time"]
        DB[(free-exercise-db<br/>public domain)] --> CAT[build-catalog / build-groups / sync-exercises]
        MH[(MakeHuman CC0 mesh)] --> MAN[build-mannequin]
        TXT[SigLIP text model] --> SC[build-scan-classes]
    end
    CAT --> DATA["src/data/generated-*.ts<br/>exercises, movements, photos"]
    MAN --> MESH[generated-mannequin.ts]
    SC --> EMB[generated-scan-classes.ts]
    subgraph Phone["On the phone"]
        UI[Expo Router screens] --> LIB["lib/: overload, recovery, builder,<br/>week, rest timer, scan score"]
        LIB --> SQL[(SQLite)]
        UI --> F3D["form3d/: kinematics → mannequin → stage"]
        UI --> WV[WebView: SigLIP vision encoder]
    end
    DATA --> UI
    MESH --> F3D
    EMB --> LIB
```

---

## Install on Android

1. Open the [latest release](https://github.com/talha-shahzad/formforge/releases/latest) on your phone and download the `.apk` file under **Assets**.
2. Open it. If Android asks, allow your browser or file manager to install unknown apps.
3. Tap **Install**. A new version installs over the old one and keeps your logged sets.

The APK is for Android phones (arm64) and is signed with React Native's standard debug key: fine for installing it yourself, not a Play Store build.

## Run it

Requirements: Node 20 or later and the **Expo Go** app on your phone. Every module the app uses is included in Expo Go, so no native build is needed to try it.

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go (Android) or the Camera app (iOS). The first time you use the Scan tab, it downloads the vision model once (about 100 MB). After that, recognition works offline.

## Build the Android APK

The release APK is built locally, without an Expo account or cloud build.

```bash
npx expo prebuild --platform android     # only if android/ does not exist yet
cd android
./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
# → android/app/build/outputs/apk/release/app-release.apk (about 120 MB)
```

For a new version, raise `version` in `app.json` and `versionName` in `android/app/build.gradle`, and add one to `versionCode`. A phone refuses an APK whose `versionCode` is lower than the installed one.

<details>
<summary><b>Windows build notes (learned the hard way)</b></summary>

- **Java 17** and the **Android SDK**, with `android/local.properties` (not committed) pointing at both the SDK and a recent CMake:
  ```
  sdk.dir=C:/path/to/Android/Sdk
  cmake.dir=C:/path/to/Android/Sdk/cmake/3.31.6
  ```
  The SDK's default CMake 3.22.1 ships ninja 1.10, which stops with "Filename longer than 260 characters". CMake 3.31.6 (`sdkmanager "cmake;3.31.6"`) ships ninja 1.12, which does not. Windows long paths must be enabled too.
- **A keep rule for the 3D viewer.** Release builds shrink the code, and expo-gl ships no keep rules, so without this line in `android/app/proguard-rules.pro` every page with the 3D viewer crashes:
  ```
  -keep class expo.modules.gl.** { *; }
  ```
  `npx expo prebuild --clean` regenerates `android/` and deletes this rule, so put it back before building.
- **arm64-v8a** is what phones need, and building only that keeps the APK near 120 MB. For the x86_64 emulator, build with `-PreactNativeArchitectures=x86_64`.
- The APK is signed with React Native's standard debug key. That is fine for installing it yourself; the Play Store needs your own release key.
- A first build takes about an hour; later ones take a few minutes.

</details>

---

## Working on the content

The exercise library is **generated from a public database, then hand-tuned**.

```bash
node scripts/build-catalog.mjs --report   # file each database exercise under its machine
node scripts/build-groups.mjs --report    # sort every exercise into a movement, most standard first
node scripts/sync-exercises.mjs           # download missing photos, regenerate the data file
node scripts/check-catalog.mjs            # every machine has exercises, a photo and set-up text; nothing dangling
```

- **Add a machine:** add it to `src/data/machines-extra.ts` and a rule for its exercises to `scripts/build-catalog.mjs`. If it is not a single-purpose machine, give it a kind of equipment in `STATION_GEAR` (`src/data/groups.ts`). Then run `scripts/build-scan-classes.mjs` so the scanner knows it.
- **Hand-tune an exercise** (a short label, what it changes, its 3D set-up) in `src/data/variations.ts`. Hand-written entries replace the generated ones.
- **Add a 3D movement** as joint-angle keyframes in `src/data/motions.ts` (the angles are documented at the top of the file).
- **Rebuild the 3D body** with `node scripts/build-mannequin.mjs`. Muscle areas are drawn by hand in `scripts/mannequin-muscles.mjs`.
- **Preview 3D without a phone:**
  ```bash
  node scripts/preview-3d.mjs --motion horizontal_pull --t 0,0.45 --az -80,160 --muscles lats:2,biceps:1 --out row.png
  ```
- **Measure recognition** on your own photos, sorted into one folder per machine id:
  ```bash
  mkdir ../scan-tools && cd ../scan-tools && npm init -y && npm install @huggingface/transformers@3.8.1 && cd ../formforge
  TRANSFORMERS_DIR=../scan-tools node scripts/scan-eval.mjs test-photos
  ```

---

## Project layout

```
src/
  app/                    Expo Router screens
    (tabs)/               Library, Workout, Scan, Recovery, History
    machine/[id].tsx      the exercise page: choice → 3D/photos → muscles → how-to → help → history, plus the log bar
    group/[id].tsx        one movement, every way to do it, grouped by equipment
    scan/gym.tsx          gym-floor scan
    workout/plan.tsx      workout builder
    day/[date].tsx        one calendar day: its plan, and what was done
    setup.tsx             About you: the first-run questions
    programme.tsx, reminder.tsx, words.tsx, history/[id].tsx
  components/
    FormPlayer.tsx        3D player: canvas, orbit controls, scrubber
    form3d/               the scene in plain three.js: kinematics, Mannequin, Equipment, Stage
    LogDock.tsx           the docked log bar and the bottom sheet it opens
    RestTimer.tsx, SetLogger.tsx, MuscleMap.tsx, BodyMap.tsx, ExercisePhotos.tsx …
    ui.tsx                the shared parts every screen is built from
  data/                   machines, variations, motions, set-ups, troubles, ladders, glossary
                          (+ generated-*.ts: catalogue, movements, mannequin, scan embeddings)
  lib/
    clip/                 the WebView page that runs the vision model, and its React provider
    scan-score.ts         scoring, taught photos, look-alike families (also runs on a PC)
    overload.ts           progression autopilot
    recovery.ts           fatigue model
    workout-builder.ts    plan generator and swaps
    week.ts, programme.ts, rest-timer.ts, starting-weight.ts, profile.ts, progress.ts, db.ts …
  theme.ts                every colour, size and type style
scripts/                  data pipeline, mannequin builder, 3D preview, scan evaluation
docs/screenshots/         the pictures in this README, taken from the release build
previews/                 3D renders made with scripts/preview-3d.mjs
DESIGN.md, PRODUCT.md     the design system and the product brief
PLAN.md                   the roadmap and the log of each version
```

---

## Honest limits

- **Recognition is a helper, not an authority.** About half its first guesses are right, and the right machine is in its top three about four times in five. That is why it always asks you to confirm.
- **The 3D figure shows where a muscle is, not exact anatomy.** Each muscle is one to three rounded areas on the skin. Extreme positions (arms straight overhead, a deep squat) can pinch the skin a little, and the machines are simple models.
- **Only Android has been tested on a device.** The code is cross-platform, but no iPhone build has been checked.
- **Kilograms only, English only, for now.**
- **All data is local.** Deleting the app deletes your history, and there is no sync.

---

## Credits and licences

- **Code:** [MIT](LICENSE).
- **Exercise photos and technique text:** [free-exercise-db](https://github.com/yuhonas/free-exercise-db), released into the public domain (Unlicense). The app uses 692 of its 876 entries.
- **3D body:** the [MakeHuman](https://github.com/makehumancommunity/makehuman) base mesh, skeleton and body-shape targets, CC0 1.0. The files used, and where each came from, are in `scripts/makehuman/`. The movements and machine models were built for this app by hand, not motion-captured.
- **Recognition model:** [SigLIP base patch16-224](https://huggingface.co/Xenova/siglip-base-patch16-224) (Apache 2.0), run with [Transformers.js](https://github.com/huggingface/transformers.js).
- **Lateral raise machine photo:** ["Shoulder Fly Machine"](https://commons.wikimedia.org/w/index.php?curid=179972398) by Aliva Sahoo, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), unmodified apart from scaling. The credit is shown under the photo in the app.
- **Font:** Barlow Condensed by Jeremy Tribby, SIL Open Font License 1.1 (`assets/fonts/OFL.txt`).
