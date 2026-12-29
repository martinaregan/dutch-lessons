# Dutch lessons

Slow Dutch for a total beginner. 24 weeks, a few minutes at a time, with two cats watching.

Home is a canal you work your way down. Each week has 2 to 4 short lessons, a practice round with a role play, a 10 question test (8 to pass) and a speaking stop.

- **Lessons:** tap what you hear, match pairs, build sentences, fill in missing words, say it out loud, and a sign in NGT. Anything you get wrong comes back at the end.
- **ChatGPT:** every lesson can be done out loud. Finish one in the app and it offers the same phrases with ChatGPT, or let ChatGPT teach the lesson instead. Paste its recap back in and the phrases you struggled with come back in your lessons.
- **Speaking stop:** the end of each week, with that week's phrases and role play. You can skip it.
- **XP, streak and daily goal:** one lesson a day keeps the streak.

Words has every phrase with a recording, practice for difficult words and flashcards. Signs has five NGT signs a week. The Dutch recordings and sign films are in the repo, see CREDITS.md.

Open it at https://martinaregan.github.io/dutch-lessons/

Progress is saved on the device, and in the private life-hub-data repo as dutch-lessons.json if GitHub is connected.

`lessons.js` has the Dutch, `words.js` has the pronunciation and signs, `audio.js` lists the recordings, `cats.js` draws Albert and Milly, `play.js` runs the lessons and the path, `app.js` does everything else. `python3 tests/run.py` plays every stop in all 24 weeks.
