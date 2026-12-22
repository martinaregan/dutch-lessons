# Dutch lessons

Slow spoken Dutch for a total beginner. 24 weeks, three short sessions a week, no more than 5 new phrases a session. ChatGPT Voice does the teaching and this app keeps track.

1. "Start today's lesson" copies a prompt with that session's phrases and my difficult words, then opens ChatGPT
2. Paste it, send it, tap the voice button and do the lesson
3. End voice, type "recap" and paste the reply back into the app. It ticks off the session, saves the score and brings back anything I got wrong. 8 out of 10 in session 3 moves on a week

There's also a word list with pronunciation, a daily flashcard round, five NGT signs a week and backup voice lessons in Settings that use the phone's own voice.

Open it at https://martinaregan.github.io/dutch-lessons/

Progress is saved on the device, and in the private life-hub-data repo as dutch-lessons.json if GitHub is connected.

`lessons.js` has the Dutch, `words.js` has the pronunciation and signs, `app.js` runs everything. `python3 tests/run.py` checks it all with a pretend voice and mic.
