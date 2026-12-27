# Lessons in the app, Duolingo style

Agreed with Martina on 27 December 2026.

**Why:** the app only sent her to ChatGPT for each lesson. She wants to learn inside it with quick tap questions, the way Duolingo works.

**What it does**
- Home is a winding path through the 24 weeks, with the canal houses along it and one big button for the next lesson.
- A week is 2 to 4 lessons (2 or 3 new phrases each), a practice round with the role play, a 10 question test (8 to pass) and a speaking stop.
- One question per screen: tap what you hear, what does this mean, match pairs, word tiles, missing word, say it out loud, NGT signs.
- Wrong answers come back at the end of the lesson until they're right.
- XP, day streak, daily goal, sounds. Cartoon Albert (ginger and white) and Milly (black and white).
- ChatGPT Voice stays as the speaking stop at the end of each week.

**Not doing:** hearts, leagues, notifications, any Duolingo artwork.

**Rules**
- As few taps as possible: tapping an answer checks it, and right answers move on by themselves.
- Old progress still counts. Words, Signs and Settings stay.
- The speaking stop never blocks the next week. She can skip it.
- Failing the test doesn't wipe the week. She practises the ones she missed and tries again.

**Ways considered**
1. Lessons in the app, ChatGPT at the end of each week. Picked: quick daily lessons, and real speaking practice stays.
2. Lessons in the app, no ChatGPT. Simpler, but hardly any conversation practice.
3. Keep ChatGPT lessons and add XP on top. Least work, but it still isn't Duolingo.

**How it's split**
- `play.js`: the path's stops, making questions, running a lesson, XP and streak
- `cats.js`: the two cats
- `app.js`: phrases, progress, sound, ChatGPT prompt and recap, the pages
- `tests/run.py`: plays every stop in all 24 weeks

**Easy to get wrong:** two right answers on screen at once (hallo and hoi, je and jij), stopping halfway, no internet for the sign films, two lessons either side of midnight, and an old phone copy syncing over new progress.
