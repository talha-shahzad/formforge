# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users

Two audiences, served equally (confirmed by the owner, 2026-11-25):

- **Beginners** who need to recognise a machine and be shown how to use it correctly.
- **Regular lifters** who already know the exercises and want fast logging, progression targets and recovery tracking.

Inferred from the feature set, not yet confirmed: the app is used on the gym floor, standing at a machine between sets, phone in one hand, often with only a few seconds of attention.

## Product Purpose

FormForge is a gym companion. It identifies the machine in front of you from a photo, shows how to do each exercise on it (real start and finish photos, step-by-step technique, the muscles worked, and for some exercises a 3D figure), logs sets, tells you what weight and reps to aim for next time, and shows which muscles have recovered.

Success for a beginner: they can walk up to an unfamiliar machine and do the exercise correctly. Success for a regular: logging a set takes a few taps and the next target is already worked out.

## Positioning

Everything runs on the phone. There is no account, no backend and no photo upload; machine recognition runs on the device. Technique content comes from a sourced exercise database, not from invented illustrations.

## Operating Context

- Library of 62 machines and stations, 705 exercises. Read it by machine, or by exercise: 41 movements, each listing the equipment it can be done with, filtered by what you have. Search by machine, exercise or muscle.
- Machine page: photos, exercise picker, set logger, the same movement with other equipment, muscles worked, 3D technique (81 exercises), steps, history.
- Workout tab: the session in progress. History tab: finished sessions. Recovery tab: front/back muscle map. Scan tab: identify one machine, or scan a gym floor to build "My gym".
- Gym reminder: a notification at a time the user sets, every day or on chosen days, scheduled on the phone (the owner asked for it on 2026-11-28).
- Workout builder: proposes a session from the muscles that are fresh, using the gym's machines or only the equipment chosen (dumbbells, a barbell, no equipment at all). Any exercise in a plan can be swapped for the same movement done another way. The owner asked for this on 2026-11-27: "sometime you want to complete exercise but you do not have machines but only dumbell", and home workouts.

## Capabilities and Constraints

- Expo SDK 58 / React Native, run through Expo Go; Android and iPhone from one codebase (owner confirmed both, 2026-11-25). Only Android can be tested on the owner's machine.
- **Speed and reliability come first.** The owner asked for the redesign "keeping in view the speed and reliability". The test device has 1.5 GB of RAM and has shown "app not responding" when a screen was too heavy.
- Works offline once installed, apart from a one-time download of the recognition model.
- Sets are stored locally in SQLite. Weights are in kilograms.
- Photos are 850 x 567 JPEGs, about 83 MB in total.
- The 3D figure is hand-built and covers only part of the library; pages without it say so.

## Brand Commitments

- The name is FormForge.
- No part of the current look is binding. The owner chose "change anything": colours, fonts, cards, buttons and the tab bar may all be replaced (2026-11-25). Screens keep their content and functions.
- The result must not feel **flashy or game-like** (badges, confetti, streak flames, heavy animation), **cold and corporate** (a banking app or admin dashboard), or **slow and heavy** (effects that make scrolling or opening pages lag). The owner did not object to density.
- The owner called the current look "too basic".
- Earlier, the owner rejected hand-drawn stand-ins for machines and asked for authentic, sourced media and complete coverage.

## Evidence on Hand

- 1,354 exercise photos in `assets/exercises/`, from free-exercise-db (public domain), with names, steps, level and muscle lists in `src/data/source-exercises.ts`.
- One machine photo under CC BY-SA 4.0 in `assets/machines/`, which must keep its credit line.
- There are no testimonials, ratings, user counts, awards or brand assets beyond the name. None may be invented.

## Product Principles

1. **Glanceable under load.** The next action and the current numbers must read in a second, at arm's length, mid-workout.
2. **Real over illustrative.** Show the actual machine and the actual movement; never a decorative stand-in.
3. **The log is the fastest path.** Recording a set should never be more than a few taps from wherever you are.
4. **Honest about gaps.** When there is no 3D model or no photo, say so plainly instead of filling the space.
5. **Fast before fancy.** Nothing visual is worth a dropped frame or a slower page.
