# FormForge plan

Last updated 26 December 2026. Nothing on this list is built yet unless it says so.

## Where the app is now

Built and in the APK (`FormForge-1.7.0.apk`, 26 December 2026): a first-run flow (one question to a screen, then a "Your start" page that recommends one thing to do first and says what each answer changed), gentle exercises as their own pages sorted by what you have, labelled filters in the Library; programmes in two categories, Beginner at the gym (with the weight and reps of this week, next week, in a month and week 8 for every machine) and Women at home (eight weeks at home with body weight, or with dumbbells or a kettlebell, each week's weight and reps set out); a new exercise page layout, with the exercise choice at the top, the 3D figure or photos straight under it, the muscles, then the text, and the logger moved into a bar docked to the foot of the screen; troubleshooting for each movement, progress in a sentence, a simple mode, gym words and gentle options (item 8), a first-run setup, a guide to finding a starting weight, a rest timer, easier and harder versions of each movement and an eight-week beginner programme (item 8), the week planner (item 4), the library of 62 stations and 718 exercises with setup text for every station, the stronger scan model, the new 3D figure (a muscular body that shows the working muscles on its skin), the same exercise with other equipment, home and body-weight workouts, the workout builder, set logging with next-weight targets, recovery, history, gym scan, and the daily gym reminder.

Version 1.0.0 ran on the owner's phone; the problems found there are in the log at the end. Still unchecked: versions 1.1.0 to 1.7.0 on a real phone, how long a scan takes there, how smoothly the new 3D figure runs there, and everything on iPhone.

## Next, in the order I would build it

### 1. One set of categories in the Library (small)

**The problem.** The Machines list filters by Push, Pull, Legs, Core, Cardio, Free weights and Functional. The Exercises list is grouped by Chest, Shoulders, Back, Arms, Legs, Core and Power. Two vocabularies for the same library, and "Free weights" and "Functional" are kinds of equipment sitting in a row of training splits.

**The change.** Use body parts in both lists, because that is how people look for things ("where is the chest machine"):

- Machines filter becomes: All, My gym, Chest, Shoulders, Back, Arms, Legs, Core, Cardio.
- A station that serves many body parts (cable machine, dumbbells, barbell) shows under every part it has exercises for.
- Push, Pull and Legs stay where they belong, as a workout focus in the builder.

### 2. Clear setup for every exercise (large, mostly writing)

**What you asked for.** For each exercise: where the bench goes, where the pulleys or levers are set, how the arms are held and move. Cable chest fly was your example.

**Correction (9 December).** This plan first said all 62 stations had hand-written setup. That was wrong: only 26 did, and their setup was hidden whenever the exercise had database steps, which is nearly always.

**Done on 9 December.**

- All 62 stations now have their own Set up, Cues and Common mistakes, each checked against the machine (seat, pads, pin, safety catches).
- A "Set up" block shows on every exercise page, above "How to do it".
- 137 exercises have their own setup lines on top of the station's: pulley height, handle, grip, bench and stance. That covers every exercise on the cable machine, cable crossover, triceps pushdown, lat pulldown and seated row, every hand-written variation, and the main lift of the bench, rack, dumbbells, pull-up bar and EZ bar.
- A station's cues and mistakes no longer show on an exercise that moves differently (for example squat cues on a Smith machine bench press).

**Still to do.**

- About 580 exercises on free weights, body weight, bands and the like show the station's setup plus the database's steps, with no lines of their own. The database steps are not mine and I have not checked them one by one. 34 of them have only one or two steps and 5 have none.

**The change.** Every exercise page gets the same short block above the steps:

- **Set the machine**: bench or seat position, pulley or lever height, which handle.
- **Set yourself**: where you sit, stand or lie, grip, starting arm or leg position.
- **The movement**: the path, where it stops, the breathing.
- **Watch for**: the two or three mistakes that matter for this exercise.

Remaining passes:

1. The 39 exercises with thin or missing steps.
2. The most standard exercise of each movement on dumbbells, barbell, kettlebell and body weight.
3. Everything else.

### 3. Spoken coaching (small, free)

**Yes, this can be free.** Phones have a built-in voice. The app hands it text and the phone speaks it: no account, no internet, no cost per use.

**The change.** A "Listen" button on the exercise page. It reads the block from item 2 in order (set the machine, set yourself, the movement, watch for), with Pause and Stop, and stops by itself when you leave the page.

**Limits to know.**

- The voice is the phone's own, so it sounds like the phone's assistant voice, not a recorded coach.
- English only at first.
- It needs one new app component, so it arrives with a new APK.
- Worth building after item 2, so it has good text to read.

### 4. Week planner (done, with two gaps)

**What you asked for.**

- You lay out your week: which day is which workout, with which exercises.
- Every week is its own. Monday this week can be Chest and Triceps, Monday next week Biceps and Triceps. Nothing repeats unless you want it to.
- The day's workout is waiting for you when you open the app, but you can change today's exercises, or the whole of today, without touching any other day or week.
- You can look back at a week and see what you did: which machine, which weight.

**Done on 14 December (version 1.3.0).**

- **The week on the Workout tab.** Seven days, today outlined, each marked as planned or trained. Arrows move to earlier and later weeks.
- **Planning a day.** Press a day. Say what to train (push, pull, legs, full body, core, or whatever has recovered) and the app drafts it from your gym's machines, or choose the exercises yourself. Either way the list can be changed: add an exercise, remove one, set two, three or four sets.
- **Each date holds its own plan.** Changing or clearing a day changes that date only.
- **Copy last week** fills an empty week from the week before; days already planned are left alone.
- **Today.** When today has a plan, the Workout tab leads with it and a Start button. Weights are worked out from your last workouts at that moment. "Build a different one" starts something else today and changes no plan.
- **Looking back.** Any past day shows each exercise done, the number of sets, the best set, and the change in that weight since the last time you did the exercise.

**Not built.**

- The daily reminder does not name the day's workout yet. It still says "Time to train".
- Looking back is one day at a time. There is no single page that lists a whole week.

### 5. The 3D figure and its machines (partly done)

**What you asked for (10 December).** A figure like the two pictures you sent: a muscular body that shows exactly which muscle is working and how the exercise is done, with the machine, the grip and the bar or handle clear to see. Earlier you also reported that on some exercises the machine drawn is not the right machine.

**Done on 10 December.**

- The figure made of balls and tubes is replaced by a real body: the MakeHuman open body mesh (free to use, CC0), shaped muscular, posed by the same 29 movements as before.
- The working muscles are painted on the skin: main muscles red, assisting muscles orange. All 19 muscles the app knows have an area.
- The hands close on what they hold, and turn with the grip: knuckles up, knuckles down, or palms in.
- Bars and handles are redrawn: lat bar with angled ends and rubber grips, EZ bar with its bends, V-handle and single handle hanging from a ring on the cable, rope with end knobs, barbell with collars. The weight stack shows separate plates.
- The feet stay flat on the floor or foot plate.
- New accessory: dumbbells. New movement: the dumbbell lateral raise, seated on a bench (your first picture) and standing. Three dumbbell exercises use it.
- The lights turn with the camera, so the side you look at is always the lit one.
- A tool draws any movement to a picture on the PC in about 20 seconds, so a pose or a muscle area can be checked without a phone.

**Still to do.**

- 81 of the 718 exercises have a 3D figure; the other 637 show photos only. Nearly all of the 637 are free-weight, body-weight and cable-station exercises. Each new movement needs its positions written by hand; dumbbells, barbell and bench come first because they cover the most exercises.
- The machines are still simple models built from tubes, pads and plates. I have not yet been told which ones look wrong, so none was corrected against its real photo.
- Each muscle is one to three rounded areas, which shows where it is but not its true outline.
- The leg machines show the hands held by the hips with no handle drawn.
- Not yet run on a real phone.

**I need from you:** the names of the machines or exercises where the machine looks wrong, and what is wrong (missing seat, wrong pulley position, wrong handles and so on). A screenshot is enough.

### 6. Small items

- A loading indicator while the 3D view starts (today it is blank for a moment).
- The hidden web view that Scan uses starts when the app opens. On a slow phone that can freeze the first launch for a few seconds. It should start the first time Scan is opened instead.
- The model download bar can show 100% for a moment before the real figure, because it averages a tiny file with the large one.
- A signing key of your own, if the app is ever to go on the Play Store.
- iPhone check, when a Mac or an Expo account is available.

### 7. Scan: make it trustworthy (partly done)

**What was wrong.** The recognition model was too weak to tell gym machines apart. Measured on 30 real phone photos of gym equipment, its first guess was right 17% of the time.

**Done on 9 December.**

- A stronger model, with each machine described by its names as well as its looks: first guess right 53% of the time, the right machine among the top three 83% of the time, on the same 30 photos.
- The download is smaller than before (about 100 MB against 150 MB).
- The result screen now asks "Which one is it?" when it is not sure, and lists machines that look the same in a photo next to each other.
- Tapping the right machine teaches the app that photo, so it learns your gym's machines as you use it. In testing, one taught photo was enough to get that machine right the next time.

**Still to do.**

- Test on the owner's own photos. Thirty public photos is a small sample.
- Half of first guesses are still wrong. Getting well beyond that needs either a model trained on labelled gym-machine photos or an online service, and the second is not free.
- Check the speed on a real phone: the new model does more work per photo.

### 8. Easy for a beginner of any age (done)

**What you asked for (14 December).** The app should be easy for people of all ages, and take someone from not knowing how to start an exercise, through getting better at it, to its alternatives. You approved building in the order below.

**Done on 14 December (version 1.3.0).**

- **About you.** The first time the app opens it asks how long you have trained, what you train for, and where (version 1.4.0 adds two more questions, below). Each answer says under it what it changes. It can be skipped, and changed later from the Workout tab.
- **Find your starting weight.** On an exercise with no history the app names a light weight to try, asks how it felt (easy, hard but finished, too hard) and moves up or down until one is hard at the end. For someone new to training it opens by itself; for anyone else it is one tap away. It never suggests less than the lightest real setting (one plate of a stack, the empty bar).
- **Rest timer.** Logging a set starts a countdown on the exercise page, longer for big lifts than small ones and set by your goal. It can be made longer or shorter (the app remembers), or skipped. The phone buzzes at the end, and sends a notification if you have allowed notifications.
- **Too hard, too easy.** Every strength exercise now says what to change first (a step of weight, the reps, the tempo). 16 movements have a hand-written ladder from the easiest version to the hardest: pull-up, push-up, bench press, dip, squat, lunge, deadlift, hip hinge, shoulder press, row, crunch, leg raise, plank, hip thrust, leg curl and back extension. 266 exercises sit on a ladder and are offered the next step down and up, each with one sentence on why it is easier or harder.

- **Programmes, two categories (built, 1.6.0).** The Programmes page opens with a choice of "Beginner · gym" and "Women · at home". The gym programme shows, under each machine, the weight and reps for this week, next week, in a month and week 8, worked out with the autopilot's own rule from what has been logged (a light first guess where there is no history), and worked out again after every session. The home programme is eight weeks of body-weight training with no equipment, two to four days a week: squats, bridges, incline push-ups, dead bugs, step-ups, kickbacks, supermans, chair dips, reverse crunches, and from week 5 a short burst for the heart; each week sets its sets and reps, and harder versions replace easy ones (one-leg bridge from week 5, walking lunges from week 7). A choice of weights at home (nothing, dumbbells, or a kettlebell, with water bottles or a backpack named as stand-ins) swaps in weighted versions: dumbbell squat, floor press, step-up then rear lunge, Romanian deadlift, one-arm row and triceps kickback; kettlebell goblet squat, floor press and row. Each has a starting weight (2 to 8 kg) that goes up one size from week 5. While it runs, the exercise page and the planned days use its sets, reps and weight instead of the autopilot's.
- **Beginner programme.** Eight weeks on machines. You pick two or three training days and the app writes two whole-body sessions, A and B, into your weeks in turn. It starts at two sets, goes to three after two weeks, and adds one exercise to each session for the last three weeks; the app raises each weight as before. It uses only machines your gym has, leaves days you planned yourself alone, and can be removed again.

**Done on 14 December (version 1.4.0).**

- **Something feels wrong?** Each strength exercise lists what people most often notice on that movement ("I feel it in my lower back", "my knees fall inwards", "I have to swing to lift it"). Pressing one shows what to change and, where there is one, an exercise to move to and why. An exercise that loads a part you said needs care is not offered there. 506 exercises have entries written for their movement; every exercise also has four general ones (cannot feel the muscle, the machine does not fit, grip gives out, out of breath). Every list ends with the same line: for sharp or joint pain, stop and see someone.
- **Progress in a sentence.** The History section of an exercise now starts with one line, such as "You lift 10 kg more on this than 4 weeks earlier (30 kg then, 40 kg now)". After three visits in a row at the top of the rep range with the same weight, or three visits marked easy, it says it is time for more weight. The Workout tab says how many days you trained this week and last.
- **Simple mode.** A fifth setup question. With it on, an exercise page opens with the photos, the weight and the steps only; every other section is a row that opens when pressed, and the 3D figure does not start until its row is opened. The set logger leaves out the effort score, and the page drops the one-rep-max figures and the level tags.
- **Gym words.** 23 words (set, rep, pin, effort, failure and so on), each in a sentence, on their own screen. It opens from the Workout tab and from an exercise page in simple mode.
- **Gentle options.** A fourth setup question: do knees, shoulders or lower back need care? Workouts the app drafts (Build a workout, a drafted day, the beginner programme) then leave out the movements that load that part most, and an exercise that loads it says so with what to watch. A Gentle filter on the Library's exercise list and on each movement's page shows only beginner exercises on a machine, a cable or a band, or on the floor (170 of them). Before the first set of an exercise that has a target weight, the page suggests one warm-up set at half of it.

**Still to do.**

- Nothing from the list you approved on 14 December.

**How these fall short of the description.**

- Simple mode does not enlarge the text itself: the app follows the phone's own text-size setting, and the setup screen links to it.
- The "words explained when tapped" idea became a separate screen. Words inside the text of a page are not pressable.
- The care rules and the Gentle filter are rules of thumb by movement and equipment that I wrote. No physiotherapist has reviewed them, and the app says so where it uses them.
- The troubleshooting is written per movement, not per exercise, so two exercises of the same movement share their entries.

**Limits to know.**

- Curls, triceps work, raises and other single-joint exercises have no ladder: for those the honest answer to "too hard" is less weight, and the app says so.
- The exercise database's own beginner, intermediate and expert labels are rough. They are used only to point from a harder exercise to the movement's standard beginner version, never to name a harder one.
- Not promised: checking your form with the camera, and medical advice. For pain the app should say stop and see someone.
- **First-run flow and gentle pages (built, 1.7.0).** The five setup questions now come one to a screen, with a progress count, Back and Next at the foot of the screen, and every answer showing what it changes before it is chosen. The last one leads to "Your start": one recommendation on the platform (Beginner · gym for someone new at a gym, the home programme for someone at home, Build a workout otherwise) with its first session listed, the other ways in, and what each answer changed. Gentle is no longer a switch among the Library's equipment chips: it has its own pages, first "What do you have?" (no equipment, dumbbells, a kettlebell, bands, gym machines, cables), then that kind's exercises by body part, with exercises that load an area needing care left out or marked. Gentle now covers beginner squats, lunges and step-ups with body weight, dumbbell work, and a short list of kettlebell rows and floor presses. The Library's chip rows have a label above and a line under them saying what is shown.

## Questions that change the build

1. **Which 3D machines look wrong?** (item 5) And which exercises do you most want a 3D figure for next?
2. **Does your week start on Monday?** It does in the app now. Say so if it should start on another day.
3. **Is an English voice enough for now?** I will assume yes.
4. **Pounds as well as kilograms?** The app works in kilograms only. I will assume that is enough until you say otherwise.
5. **Any language besides English?** I will assume English only.

## Log

- **26 December 2026.** Owner found 1.6.0 confusing: after the five setup questions the app said nothing and dropped them in the Library; the Library's chips had no label, so it was unclear what each did; "Gentle" was a switch that stayed on while the equipment chips beside it were changed; and gentle exercises should come by kind (dumbbells, kettlebells, body weight such as squats and lunges). Built the first-run flow, the Your start page and the gentle pages described above. Version 1.7.0.
- **25 December 2026.** Owner asked for categories: a beginner option that says which workout and exercises to do and what weight to take this week, next week and in a month, and an option for women who want to tone rather than build size, with exercises at home and no machines. Asked: the women's option is named for women ("Women · at home") and uses body weight only. Built: the Programmes page with the two categories, the week-by-week weight forecast for the gym programme, the eight-week home programme, and its sets and reps on the exercise page and planned days. While it was being built the owner added that dumbbells and kettlebells (or stand-ins for them) are common at home, so the home programme got a choice of weights with weighted versions of its exercises. Version 1.6.0.
- **15 December 2026.** Owner asked for the exercise page to be reordered: the options on top with what they change straight under them (the 3D figure, then the muscle chart, then how to do it), the sets and history lower down, and the big logging panel turned into a button or a floating widget, my choice. Built: that order, and a docked bar at the foot of the screen that shows the next set or the rest and opens the logger as a sheet (chosen over a round floating button because the bar shows the next weight without opening anything and matches the square look of the app). Also fixed: the list of the workout's sets numbered the newest set as set 1. Version 1.5.0.
- **14 December 2026, later.** Owner said to build the rest of the beginner list. Built: troubleshooting per movement, progress in a sentence, simple mode, gym words, gentle options. Version 1.4.0.
- **14 December 2026.** Owner asked what would make the app easy for a beginner of any age and approved building the answer in order. Built: first-run setup, starting-weight guide, rest timer, easier and harder versions, beginner programme (item 8) and the week planner (item 4). Version 1.3.0.
- **10 December 2026.** Owner sent two reference pictures of the 3D figure wanted (a muscular body with the working muscle lit, on a bench with dumbbells and on a cable row). The figure was rebuilt on a real body mesh with muscles painted on the skin, hands that grip, redrawn bars and handles, and a first dumbbell movement: see item 5. Version 1.2.0.
- **9 December 2026.** Owner tested the APK on a phone and reported three problems: back machines missing grips, the Scan model giving wrong answers, and machine wording not matching the machine. Grips added (cable row: wide, straight bar, underhand, neutral, rope; pulldown: neutral, rope; chest and shoulder press machines: neutral). Setup text written and checked for every station (see item 2). Scan model measured and replaced: see item 7.
