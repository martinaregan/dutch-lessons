/* The 24-week Slow Dutch plan.
   Phrase: [dutch, english, tip, options]
     options.acc  = other answers to accept ("*" stands for any words)
     options.hear = something staff say to you, so the quiz asks what it means
     options.enOk = English words that count as understanding it
   split = how many phrases belong to session 1 (the rest are session 2)
   role  = the role play at the end of session 3
     a = what they say, en = the meaning, go = what you should do, ex = example answer, ok = other accepted answers */
const STAGES = [
  { n: 1, name: 'Hello and getting by', from: 1, to: 5 },
  { n: 2, name: 'Numbers and you', from: 6, to: 10 },
  { n: 3, name: 'Family, days and coffee', from: 11, to: 15 },
  { n: 4, name: 'Out and about', from: 16, to: 20 },
  { n: 5, name: 'First small talk', from: 21, to: 24 }
];

const WEEKS = [
{ n: 1, topic: 'Hello and thanks', split: 5,
  note: 'The Dutch g is the ch in loch, so you already have it.',
  items: [
    ['hallo', 'hello', 'The stress can go on either half. Both are fine.'],
    ['hoi', 'hi', 'Rhymes with boy. This is the everyday one.'],
    ['goedemorgen', 'good morning', 'Both g sounds are the ch in loch. People often shorten it to "morgen".', { acc: ['morgen'] }],
    ['goedemiddag', 'good afternoon', 'The g at the end is the loch sound too.', { acc: ['middag'] }],
    ['goedenavond', 'good evening', 'The d at the end sounds like a t.', { acc: ['avond', 'goede avond'] }],
    ['doei', 'bye', 'Sounds like "doo-ee", said quickly. Casual.', { acc: ['doeg'] }],
    ['tot ziens', 'goodbye', 'ziens sounds like "zeens". A bit more formal than doei.'],
    ['dank je wel', 'thank you', 'The j is a y sound: "dank yuh vel".', { acc: ['bedankt', 'dankjewel'] }],
    ['alsjeblieft', 'please, or here you go', 'Say "als-yuh-bleeft". You also hear it when someone hands you something.', { enOk: ['please', 'here you go', 'here you are'], acc: ['alstublieft'] }]
  ],
  role: { title: 'At the bakery', who: 'Baker', turns: [
    { a: 'Goedemorgen!', en: 'Good morning!', go: 'Say good morning back.', ex: 'Goedemorgen', ok: ['hallo', 'hoi', 'morgen'] },
    { a: 'Alsjeblieft.', en: 'Here you go.', go: 'They hand you your bread. Say thank you.', ex: 'Dank je wel', ok: ['bedankt', 'dank u wel', 'dank je'] },
    { a: 'Tot ziens!', en: 'Goodbye!', go: 'Say goodbye.', ex: 'Tot ziens', ok: ['doei', 'doeg'] }
  ] } },

{ n: 2, topic: 'Who you are', split: 4,
  note: 'Everything here uses jij, the informal you. In fast speech it turns into "je".',
  items: [
    ['ja', 'yes', 'Sounds like "yah".'],
    ['nee', 'no', 'Sounds like "nay".'],
    ['Ik heet {name}', "I'm called {name}", 'heet sounds like "hate".', { acc: ['ik heet *', 'ik ben {name}'] }],
    ['Hoe heet jij?', "What's your name?", 'hoe sounds like "who".'],
    ['Ik kom uit Ierland', "I'm from Ireland", 'uit has the tricky ui sound. Start with "ow" and round your lips.'],
    ['Waar kom jij vandaan?', 'Where are you from?', 'The v is close to an f.'],
    ['Ik woon in Amsterdam', 'I live in Amsterdam', 'woon rhymes with bone.'],
    ['Leuk je te ontmoeten', 'Nice to meet you', 'The eu in leuk is like the French "deux".']
  ],
  role: { title: 'Meeting a neighbour', who: 'Sanne', turns: [
    { a: 'Hoi! Ik heet Sanne. Hoe heet jij?', en: "Hi! I'm called Sanne. What's your name?", go: 'Tell her your name.', ex: 'Ik heet {name}', ok: ['ik heet *', 'ik ben *', '{name}'] },
    { a: 'Leuk je te ontmoeten! Waar kom jij vandaan?', en: 'Nice to meet you! Where are you from?', go: "Say you're from Ireland.", ex: 'Ik kom uit Ierland', ok: ['uit ierland', 'ierland'] },
    { a: 'Leuk! Woon jij in Amsterdam?', en: 'Nice! Do you live in Amsterdam?', go: 'Say yes, you live in Amsterdam.', ex: 'Ja, ik woon in Amsterdam', ok: ['ja', 'ik woon in amsterdam'] }
  ] } },

{ n: 3, topic: 'The tricky sounds', split: 3,
  note: 'This week is about sounds: g, ui, ij, ei, oe and eu. Copy what you hear and exaggerate it.',
  items: [
    ['goed', 'good', 'Loch sound, then "oot". oe is always an "oo" sound.'],
    ['acht', 'eight', 'The ch is the same loch sound as g.'],
    ['huis', 'house', 'The ui sound. Start saying "house" and push your lips forward.'],
    ['mijn', 'my', 'ij sits somewhere between "main" and "mine".'],
    ['klein', 'small', 'ei is exactly the same sound as ij.'],
    ['leuk', 'nice, or fun', 'Say "lay" with your lips rounded, then a k.', { enOk: ['nice', 'fun'] }]
  ],
  role: { title: 'Seeing a friend\'s place', who: 'Daan', turns: [
    { a: 'Hoi! Alles goed?', en: 'Hi! Everything good?', go: 'Say good.', ex: 'Goed', ok: ['ja', 'ja goed', 'alles goed', 'heel goed'] },
    { a: 'Dit is mijn huis.', en: 'This is my house.', go: "Say it's nice.", ex: 'Leuk', ok: ['leuk huis', 'goed'] },
    { a: 'Is jouw huis klein?', en: 'Is your house small?', go: 'Say yes, small. Or no.', ex: 'Ja, klein', ok: ['ja', 'nee', 'klein', 'mijn huis is klein'] }
  ] } },

{ n: 4, topic: 'Getting by', split: 4,
  note: 'These get you out of trouble. Learn them well enough to say them in a panic.',
  items: [
    ['sorry', 'sorry', 'Same word, same meaning.'],
    ['Ik begrijp het niet', "I don't understand", 'begrijp has the loch g, then the ij sound.', { acc: ['ik begrijp niet', 'ik snap het niet'] }],
    ['Kun je dat herhalen?', 'Can you repeat that?', 'herhalen has a clear h both times.', { acc: ['kan je dat herhalen'] }],
    ['Kun je wat langzamer praten?', 'Can you speak a bit slower?', 'The n at the end of praten is often dropped.', { acc: ['kan je wat langzamer praten', 'kun je langzamer praten'] }],
    ['Wat betekent dat?', 'What does that mean?', 'Stress the middle: be-TAY-kent.'],
    ['Spreek je Engels?', 'Do you speak English?', 'spreek rhymes with "break".'],
    ['Ik spreek een beetje Nederlands', 'I speak a little Dutch', 'beetje sounds like "bay-tyuh".'],
    ['Ik leer Nederlands', "I'm learning Dutch", 'leer sounds just like English "leer".']
  ],
  role: { title: 'Someone talks too fast', who: 'Passer-by', turns: [
    { a: 'Weet je misschien hoe laat de winkel opengaat?', en: 'Do you know what time the shop opens? (You are not meant to understand this one.)', go: "Say you don't understand.", ex: 'Sorry, ik begrijp het niet', ok: ['ik begrijp het niet', 'ik snap het niet', 'kun je dat herhalen'] },
    { a: 'De winkel. Wanneer gaat de winkel open?', en: 'The shop. When does it open?', go: 'Ask them to speak a bit slower.', ex: 'Kun je wat langzamer praten?', ok: ['kan je wat langzamer praten', 'langzamer', 'kun je langzamer praten'] },
    { a: 'Natuurlijk! Spreek je Nederlands?', en: 'Of course! Do you speak Dutch?', go: 'Say you speak a little Dutch.', ex: 'Ik spreek een beetje Nederlands', ok: ['een beetje', 'ik leer nederlands', 'ja een beetje'] }
  ] } },

{ n: 5, topic: 'Review: everything so far', review: [1, 4],
  note: 'Nothing new this week. You go back over weeks 1 to 4.',
  role: { title: 'At a party', who: 'Lotte', turns: [
    { a: 'Goedenavond!', en: 'Good evening!', go: 'Say hello.', ex: 'Goedenavond', ok: ['hallo', 'hoi', 'avond'] },
    { a: 'Ik heet Lotte. Hoe heet jij?', en: "I'm called Lotte. What's your name?", go: 'Tell her your name.', ex: 'Ik heet {name}', ok: ['ik heet *', 'ik ben *', '{name}'] },
    { a: 'Waar kom jij vandaan?', en: 'Where are you from?', go: "Say you're from Ireland.", ex: 'Ik kom uit Ierland', ok: ['uit ierland', 'ierland'] },
    { a: 'Leuk! Spreek je Nederlands?', en: 'Nice! Do you speak Dutch?', go: 'Say you speak a little Dutch.', ex: 'Ik spreek een beetje Nederlands', ok: ['een beetje', 'ja een beetje', 'ik leer nederlands'] },
    { a: 'Goed, hoor! Leuk je te ontmoeten.', en: 'Very good! Nice to meet you.', go: 'Say nice to meet you.', ex: 'Leuk je te ontmoeten', ok: ['dank je wel', 'bedankt'] }
  ] } },

{ n: 6, topic: 'Numbers 0 to 10', split: 5,
  note: 'You already know acht from week 3, so there are only ten new ones.',
  items: [
    ['nul', 'zero', 'Sounds like "null" with your lips rounded.', { enOk: ['zero', '0', 'nil', 'nought'] }],
    ['één', 'one', 'Sounds like "ayn".', { enOk: ['one', '1'] }],
    ['twee', 'two', 'Sounds like "tway".', { enOk: ['two', '2', 'to', 'too'] }],
    ['drie', 'three', 'Sounds like "dree".', { enOk: ['three', '3'] }],
    ['vier', 'four', 'Sounds like "feer".', { enOk: ['four', '4', 'for'] }],
    ['vijf', 'five', 'The ij sound again.', { enOk: ['five', '5'] }],
    ['zes', 'six', 'Sounds like "zess".', { enOk: ['six', '6'] }],
    ['zeven', 'seven', 'Sounds like "ZAY-vuh".', { enOk: ['seven', '7'] }],
    ['negen', 'nine', 'Loch g in the middle. Easy to mix up with zeven.', { enOk: ['nine', '9'] }],
    ['tien', 'ten', 'Sounds like "teen".', { enOk: ['ten', '10'] }]
  ],
  role: { title: 'Counting along', who: 'Kid next door', turns: [
    { a: 'Eén, twee, drie...', en: 'One, two, three...', go: 'Say the next number.', ex: 'vier' },
    { a: 'Zeven, acht, negen...', en: 'Seven, eight, nine...', go: 'Say the next number.', ex: 'tien' },
    { a: 'Hoeveel katten heb jij?', en: 'How many cats do you have?', go: 'Say two.', ex: 'twee', ok: ['twee katten', 'ik heb twee katten'] }
  ] } },

{ n: 7, topic: 'Numbers 11 to 20', split: 5,
  note: '13 to 19 follow a pattern: the small number, then tien.',
  items: [
    ['elf', 'eleven', 'Just like the Christmas kind.', { enOk: ['eleven', '11'] }],
    ['twaalf', 'twelve', 'Long a: "twahlf".', { enOk: ['twelve', '12'] }],
    ['dertien', 'thirteen', 'der, then tien.', { enOk: ['thirteen', '13'] }],
    ['veertien', 'fourteen', 'veer, then tien. Watch out, it is not vier-tien.', { enOk: ['fourteen', '14'] }],
    ['vijftien', 'fifteen', 'vijf, then tien.', { enOk: ['fifteen', '15'] }],
    ['zestien', 'sixteen', 'zes, then tien.', { enOk: ['sixteen', '16'] }],
    ['zeventien', 'seventeen', 'zeven, then tien.', { enOk: ['seventeen', '17'] }],
    ['achttien', 'eighteen', 'acht, then tien.', { enOk: ['eighteen', '18'] }],
    ['negentien', 'nineteen', 'negen, then tien.', { enOk: ['nineteen', '19'] }],
    ['twintig', 'twenty', 'The end sounds like "tuhch", with the loch sound.', { enOk: ['twenty', '20'] }]
  ],
  role: { title: 'More counting', who: 'Kid next door', turns: [
    { a: 'Elf, twaalf, dertien...', en: 'Eleven, twelve, thirteen...', go: 'Say the next number.', ex: 'veertien' },
    { a: 'Achttien, negentien...', en: 'Eighteen, nineteen...', go: 'Say the next number.', ex: 'twintig' },
    { a: 'Hoeveel is tien plus vijf?', en: 'How much is ten plus five?', go: 'Answer in Dutch.', ex: 'vijftien' }
  ] } },

{ n: 8, topic: 'To be', split: 5,
  note: 'ik ben, jij bent, hij is, zij is. That is most of what you need.',
  items: [
    ['ik ben', 'I am', 'Say it as one word: "ikben".'],
    ['jij bent', 'you are', 'Often said as "je bent".'],
    ['hij is', 'he is', 'hij rhymes with mijn, minus the n.'],
    ['zij is', 'she is', 'Often said as "ze is".'],
    ['moe', 'tired', 'Sounds like a cow. "Moo".'],
    ['blij', 'happy', 'The ij sound again.', { enOk: ['happy', 'glad'] }],
    ['Iers', 'Irish', 'Sounds like "eers".'],
    ['Hoe oud ben jij?', 'How old are you?', 'oud sounds like "owt".'],
    ['Ik ben {age} jaar', "I'm {ageEn} years old", 'jaar sounds like "yahr". No word for "old" needed.', { acc: ['ik ben * jaar', 'ik ben * jaar oud'] }]
  ],
  role: { title: 'Small questions', who: 'Colleague', turns: [
    { a: 'Hoi! Ben jij moe?', en: 'Hi! Are you tired?', go: "Say yes, you're tired. Or no, you're happy.", ex: 'Ja, ik ben moe', ok: ['ja', 'nee', 'ik ben moe', 'ik ben blij', 'nee ik ben blij'] },
    { a: 'Ben jij Nederlands?', en: 'Are you Dutch?', go: "Say no, you're Irish.", ex: 'Nee, ik ben Iers', ok: ['ik ben iers', 'nee', 'iers'] },
    { a: 'En hoe oud ben jij?', en: 'And how old are you?', go: 'Tell them your age.', ex: 'Ik ben {age} jaar', ok: ['ik ben *', '{age}'] }
  ] } },

{ n: 9, topic: 'To have', split: 5,
  note: 'ik heb, jij hebt, hij heeft, zij heeft. Then you get to talk about the cats.',
  items: [
    ['ik heb', 'I have', 'The b sounds like a p.'],
    ['jij hebt', 'you have', 'Often said as "je hebt".', { acc: ['jij heb'] }],
    ['hij heeft', 'he has', 'heeft sounds like "hayft".'],
    ['zij heeft', 'she has', 'Often said as "ze heeft".'],
    ['Ik heb twee zussen', 'I have two sisters', 'The u in zussen is short.'],
    ['Ik heb twee katten', 'I have two cats', 'katten sounds like "KAH-tuh".'],
    ['Ze heten Albert en Milly', "They're called Albert and Milly", 'heten sounds like "HAY-tuh".', { acc: ['ze heten *'] }],
    ['Heb jij huisdieren?', 'Do you have pets?', 'Literally house animals: huis plus dieren.', { acc: ['heb jij een huisdier'] }],
    ['Ik heb het druk', "I'm busy", 'Literally "I have it busy".']
  ],
  role: { title: 'Talking about pets', who: 'Colleague', turns: [
    { a: 'Heb jij huisdieren?', en: 'Do you have pets?', go: 'Say yes, you have two cats.', ex: 'Ja, ik heb twee katten', ok: ['ik heb twee katten', 'twee katten', 'ja'] },
    { a: 'Leuk! Hoe heten ze?', en: 'Nice! What are they called?', go: 'Tell them the names.', ex: 'Ze heten Albert en Milly', ok: ['ze heten *', 'albert en milly'] },
    { a: 'Heb jij broers of zussen?', en: 'Do you have brothers or sisters?', go: 'Say you have two sisters.', ex: 'Ik heb twee zussen', ok: ['twee zussen', 'ja ik heb twee zussen'] },
    { a: 'Heb je tijd voor koffie?', en: 'Do you have time for coffee?', go: "Say no, you're busy.", ex: 'Nee, ik heb het druk', ok: ['ik heb het druk', 'nee', 'ja', 'sorry ik heb het druk'] }
  ] } },

{ n: 10, topic: 'Review: about you', review: [6, 9],
  note: 'Nothing new this week. You go back over numbers, to be and to have.',
  role: { title: 'All about you', who: 'Interviewer', turns: [
    { a: 'Hallo! Hoe heet jij?', en: "Hello! What's your name?", go: 'Say your name.', ex: 'Ik heet {name}', ok: ['ik heet *', 'ik ben *', '{name}'] },
    { a: 'Waar kom jij vandaan?', en: 'Where are you from?', go: 'Say where you are from.', ex: 'Ik kom uit Ierland', ok: ['uit ierland', 'ierland', 'ik ben iers'] },
    { a: 'En waar woon jij?', en: 'And where do you live?', go: 'Say where you live.', ex: 'Ik woon in Amsterdam', ok: ['in amsterdam', 'amsterdam'] },
    { a: 'Hoe oud ben jij?', en: 'How old are you?', go: 'Say your age.', ex: 'Ik ben {age} jaar', ok: ['ik ben *', '{age}'] },
    { a: 'Heb jij zussen?', en: 'Do you have sisters?', go: 'Say you have two sisters.', ex: 'Ik heb twee zussen', ok: ['ja', 'twee zussen', 'ja ik heb twee zussen'] },
    { a: 'En heb jij huisdieren?', en: 'And do you have pets?', go: 'Say you have two cats.', ex: 'Ik heb twee katten', ok: ['ja', 'twee katten', 'ja ik heb twee katten'] }
  ] } },

{ n: 11, topic: 'Family', split: 4,
  note: 'vriend means friend and boyfriend. With mijn in front, people usually hear boyfriend.',
  items: [
    ['mijn familie', 'my family', 'Stress the middle: fa-MEE-lee.'],
    ['mijn moeder', 'my mother', 'moeder sounds like "MOO-der". mam is mum.', { acc: ['mijn mam', 'mijn mama'], enOk: ['mother', 'mum', 'mam'] }],
    ['mijn vader', 'my father', 'The v is close to an f. pap is dad.', { acc: ['mijn pap', 'mijn papa'], enOk: ['father', 'dad'] }],
    ['mijn zus', 'my sister', 'Short u.'],
    ['mijn broer', 'my brother', 'broer sounds like "broor".'],
    ['mijn vriend', 'my boyfriend', 'Sounds like "freent". Also a male friend.', { enOk: ['boyfriend', 'friend'] }],
    ['mijn vriendin', 'my girlfriend', 'Stress the end: free-n-DIN. Also a female friend.', { enOk: ['girlfriend', 'friend'] }]
  ],
  role: { title: 'Showing photos', who: 'Friend', turns: [
    { a: 'Wie is dit?', en: 'Who is this?', go: 'It is a photo of your mother.', ex: 'Mijn moeder', ok: ['mijn mam', 'mijn mama', 'dit is mijn moeder', 'dat is mijn moeder'] },
    { a: 'En dit?', en: 'And this?', go: 'It is your boyfriend.', ex: 'Mijn vriend', ok: ['dit is mijn vriend', 'dat is mijn vriend'] },
    { a: 'En wie is zij?', en: 'And who is she?', go: 'It is your sister.', ex: 'Zij is mijn zus', ok: ['mijn zus', 'dit is mijn zus', 'dat is mijn zus'] }
  ] } },

{ n: 12, topic: 'Days', split: 5,
  note: 'morgen means tomorrow and also morning, which is why it is in goedemorgen.',
  items: [
    ['maandag', 'Monday', 'dag means day and ends in the loch sound.'],
    ['dinsdag', 'Tuesday', 'Easy to mix up with donderdag.'],
    ['woensdag', 'Wednesday', 'Sounds like "WOONS-dach".'],
    ['donderdag', 'Thursday', 'donder means thunder. Thor\'s day.'],
    ['vrijdag', 'Friday', 'The ij sound again.'],
    ['zaterdag', 'Saturday', 'Sounds like "ZAH-ter-dach".'],
    ['zondag', 'Sunday', 'zon means sun.'],
    ['vandaag', 'today', 'Long a in the second half.'],
    ['morgen', 'tomorrow', 'Loch g in the middle.', { enOk: ['tomorrow', 'morning'] }],
    ['het weekend', 'the weekend', 'Same word as English, stressed at the start.', { enOk: ['weekend'], acc: ['weekend'] }]
  ],
  role: { title: 'What day is it?', who: 'Colleague', turns: [
    { a: 'Welke dag is het vandaag?', en: 'What day is it today?', go: 'It is Monday.', ex: 'Maandag', ok: ['het is maandag', 'vandaag is het maandag'] },
    { a: 'En morgen?', en: 'And tomorrow?', go: 'Say the next day.', ex: 'Dinsdag', ok: ['morgen is het dinsdag', 'het is dinsdag'] },
    { a: 'Werk jij in het weekend?', en: 'Do you work at the weekend?', go: 'Say no.', ex: 'Nee', ok: ['ja', 'nee ik werk *'] }
  ] } },

{ n: 13, topic: 'Food and drink', split: 5,
  note: 'From here on, learn every noun with its de or het.',
  items: [
    ['de koffie', 'the coffee', 'Same as English, more or less.', { enOk: ['coffee'], acc: ['koffie'] }],
    ['de thee', 'the tea', 'thee sounds like "tay".', { enOk: ['tea'], acc: ['thee'] }],
    ['het water', 'the water', 'Long a: "WAH-ter".', { enOk: ['water'], acc: ['water'] }],
    ['het bier', 'the beer', 'Sounds just like beer.', { enOk: ['beer'], acc: ['bier'] }],
    ['de wijn', 'the wine', 'The ij sound again.', { enOk: ['wine'], acc: ['wijn'] }],
    ['het brood', 'the bread', 'brood sounds like "broht".', { enOk: ['bread'], acc: ['brood'] }],
    ['de kaas', 'the cheese', 'Long a: "kahs".', { enOk: ['cheese'], acc: ['kaas'] }],
    ['Ik drink koffie', 'I drink coffee', 'Swap in any drink you like.', { acc: ['ik drink *'] }],
    ['Ik eet brood', 'I eat bread', 'eet sounds like "ate".', { acc: ['ik eet *'] }]
  ],
  role: { title: 'Lunch', who: 'Friend', turns: [
    { a: 'Koffie of thee?', en: 'Coffee or tea?', go: 'Pick one.', ex: 'Koffie', ok: ['thee', 'koffie alsjeblieft', 'thee alsjeblieft'] },
    { a: 'En wat eet jij?', en: 'And what are you eating?', go: "Say you're eating bread, or cheese.", ex: 'Ik eet brood', ok: ['ik eet *', 'brood', 'kaas', 'brood met kaas'] },
    { a: 'Drink jij wijn?', en: 'Do you drink wine?', go: 'Answer yes or no.', ex: 'Ja, ik drink wijn', ok: ['ja', 'nee', 'ik drink *'] }
  ] } },

{ n: 14, topic: 'In a café', split: 4,
  note: 'pinnen is paying by card. It is the most useful verb in the country.',
  items: [
    ['Mag ik een koffie?', 'Can I have a coffee?', 'mag ends in the loch sound.', { acc: ['mag ik een *'] }],
    ['met melk', 'with milk', 'Two short words, said quickly.'],
    ['Ik wil graag een thee', "I'd like a tea", 'graag starts and ends with the loch sound.', { acc: ['ik wil graag *'] }],
    ['Hoeveel kost het?', 'How much is it?', 'hoeveel sounds like "who-vale".', { acc: ['hoeveel kost dat'] }],
    ['Kan ik pinnen?', 'Can I pay by card?', 'pinnen sounds like "PIN-uh".'],
    ['Mag ik afrekenen?', 'Can I pay, please?', 'Stress the start: AF-ray-ken-uh.'],
    ['Dat was het', "That's everything", 'What you say when they ask "anything else?"', { enOk: ['everything', "that's it", 'that was it', "that's all"] }]
  ],
  role: { title: 'Ordering', who: 'Barista', turns: [
    { a: 'Goedemiddag! Wat mag het zijn?', en: 'Good afternoon! What can I get you?', go: 'Order a coffee.', ex: 'Mag ik een koffie?', ok: ['mag ik een *', 'ik wil graag *', 'een koffie', 'een koffie alsjeblieft'] },
    { a: 'Met melk?', en: 'With milk?', go: 'Say yes, with milk. Or no.', ex: 'Ja, met melk', ok: ['ja', 'nee', 'met melk', 'nee dank je wel', 'ja alsjeblieft'] },
    { a: 'Anders nog iets?', en: 'Anything else?', go: "Say that's everything.", ex: 'Dat was het', ok: ['nee dat was het', 'nee', 'nee dank je wel'] },
    { a: 'Dat is drie euro.', en: "That's three euro.", go: 'Ask to pay by card.', ex: 'Kan ik pinnen?', ok: ['pinnen', 'mag ik pinnen'] }
  ] } },

{ n: 15, topic: 'Review: family, days, coffee', review: [11, 14],
  note: 'Nothing new this week. In session 3 you order for yourself and a friend.',
  role: { title: 'Coffee for two', who: 'Barista', turns: [
    { a: 'Hallo! Wat mag het zijn?', en: 'Hello! What can I get you?', go: 'Order a coffee and a tea.', ex: 'Mag ik een koffie en een thee?', ok: ['mag ik een *', 'ik wil graag *', 'een koffie en een thee'] },
    { a: 'De koffie met melk?', en: 'The coffee with milk?', go: 'Answer.', ex: 'Ja, met melk', ok: ['ja', 'nee', 'met melk', 'ja alsjeblieft', 'nee dank je wel'] },
    { a: 'Anders nog iets?', en: 'Anything else?', go: "Say that's everything.", ex: 'Dat was het', ok: ['nee', 'nee dat was het', 'nee dank je wel'] },
    { a: 'Alsjeblieft, een koffie en een thee.', en: 'Here you go, a coffee and a tea.', go: 'Say thanks, then you want to pay. Ask if you can pay.', ex: 'Dank je wel. Mag ik afrekenen?', ok: ['mag ik afrekenen', 'kan ik afrekenen', 'kan ik pinnen', 'dank je wel kan ik pinnen'] },
    { a: 'Dat is zeven euro. Pinnen?', en: "That's seven euro. By card?", go: 'Say yes.', ex: 'Ja, pinnen', ok: ['ja', 'pinnen', 'ja alsjeblieft', 'kan ik pinnen'] }
  ] } },

{ n: 16, topic: 'Time', split: 3,
  note: 'half vier means half three, so 3:30. Dutch counts the half towards the next hour and it catches everyone out.',
  items: [
    ['Hoe laat is het?', 'What time is it?', 'Literally "how late is it?"'],
    ['Het is drie uur', "It's three o'clock", 'uur sounds a bit like "oor" with your lips pushed forward.', { acc: ['het is 3:00', 'het is 15:00', '15:00', '3:00', 'het is 3:00 uur', 'het is 15:00 uur', '3 uur'], enOk: ['3', 'three', '3:00'] }],
    ['Het is half vier', "It's half three, so 3:30", 'Halfway to four. Say "half three" in your head and add one.', { acc: ['het is 3:30', 'het is 15:30', '3:30', '15:30', 'half vier'], enOk: ['half three', 'half 3', '3:30', 'three thirty', 'half past three', 'half past 3'] }],
    ['om vijf uur', "at five o'clock", 'om is "at" for clock times.', { acc: ['om 5:00', 'om 17:00', 'om 5:00 uur', 'om 17:00 uur'], enOk: ['5', 'five', '5:00'] }],
    ['nu', 'now', 'Say "new" with your lips pushed forward.'],
    ['straks', 'later, or in a bit', 'Sounds like "strahks".', { enOk: ['later', 'soon', 'in a bit'] }]
  ],
  role: { title: 'Making a plan', who: 'Friend', turns: [
    { a: 'Hoe laat is het?', en: 'What time is it?', go: "It's three o'clock.", ex: 'Het is drie uur', ok: ['drie uur', '3:00', '15:00', 'het is 3:00', 'het is 15:00'] },
    { a: 'Drink je nu koffie, of straks?', en: 'Are you having coffee now, or in a bit?', go: 'Say now, or later.', ex: 'Nu', ok: ['straks', 'ik drink nu koffie', 'ik drink straks koffie'] },
    { a: 'En hoe laat eet je?', en: 'And what time are you eating?', go: "Say at five o'clock.", ex: 'Om vijf uur', ok: ['vijf uur', 'om * uur', 'om 5:00', 'om 17:00', 'ik eet om *'] }
  ] } },

{ n: 17, topic: 'Getting around', split: 4,
  note: 'rechts and rechtdoor start the same way, so listen for the ending before you turn.',
  items: [
    ['Waar is het station?', 'Where is the station?', 'Swap in anything you are looking for.', { acc: ['waar is *'] }],
    ['de tram', 'the tram', 'Said almost like "trem".', { enOk: ['tram'], acc: ['tram', 'de trem'] }],
    ['de fiets', 'the bike', 'Rhymes with "beats".', { enOk: ['bike', 'bicycle'], acc: ['fiets'] }],
    ['links', 'left', 'Just like English links.'],
    ['rechts', 'right', 'Loch sound in the middle.'],
    ['rechtdoor', 'straight on', 'Stress the end: recht-DOOR.', { enOk: ['straight', 'straight on', 'straight ahead'] }],
    ['Ik ga met de fiets', "I'm going by bike", 'ga is the loch sound plus "ah".', { enOk: ['going by bike', 'by bike', 'bike'] }]
  ],
  role: { title: 'Asking the way', who: 'Passer-by', turns: [
    { a: 'Hallo! Kan ik helpen?', en: 'Hello! Can I help?', go: 'Ask where the station is.', ex: 'Waar is het station?', ok: ['waar is *', 'ja waar is het station'] },
    { a: 'Rechtdoor, en dan links.', en: 'Straight on, then left.', go: 'Say it back to check.', ex: 'Rechtdoor, en dan links', ok: ['rechtdoor en links', 'rechtdoor links', 'rechtdoor en dan naar links'] },
    { a: 'Ga je met de tram?', en: 'Are you going by tram?', go: "Say no, you're going by bike.", ex: 'Nee, ik ga met de fiets', ok: ['ik ga met de fiets', 'nee', 'met de fiets', 'ja'] }
  ] } },

{ n: 18, topic: 'At the till', split: 3,
  note: 'This week is mostly about understanding what staff say. They use u, the formal you.',
  items: [
    ['Heeft u een Bonuskaart?', 'Do you have a Bonus card?', 'The Albert Heijn question. You will hear it a lot.', { hear: 1, enOk: ['bonus', 'bonus card', 'loyalty card'], acc: ['heeft u een bonus kaart'] }],
    ['Heeft u een tasje nodig?', 'Do you need a bag?', 'tasje sounds like "TAH-shuh".', { hear: 1, enOk: ['bag', 'need a bag'] }],
    ['Nee, dank u', 'No, thanks', 'The formal one, for shops.', { acc: ['nee dank u wel', 'nee dank je', 'nee dank je wel'] }],
    ['Pinnen of contant?', 'Card or cash?', 'contant means cash.', { hear: 1, enOk: ['card or cash', 'cash or card', 'cash'] }],
    ['Wilt u de bon?', 'Do you want the receipt?', 'bon sounds like "bonn".', { hear: 1, enOk: ['receipt'] }],
    ['twee euro vijftig', '2 euro 50', 'euro sounds like "UH-roh" with rounded lips.', { hear: 1, enOk: ['2.50', '2 50', 'two fifty', '2 euro 50', 'two euro fifty', '250', '2 euros 50'], acc: ['2,50', '2,50 euro'] }]
  ],
  role: { title: 'Paying at Albert Heijn', who: 'Cashier', turns: [
    { a: 'Goedemiddag! Heeft u een Bonuskaart?', en: 'Good afternoon! Do you have a Bonus card?', go: 'Answer yes or no.', ex: 'Nee, dank u', ok: ['ja', 'nee', 'nee sorry', 'ja alstublieft'] },
    { a: 'Heeft u een tasje nodig?', en: 'Do you need a bag?', go: 'Say no, thanks.', ex: 'Nee, dank u', ok: ['nee', 'ja', 'nee dank u wel', 'ja graag'] },
    { a: 'Dat is twee euro vijftig. Pinnen of contant?', en: "That's 2 euro 50. Card or cash?", go: 'Say card.', ex: 'Pinnen', ok: ['pinnen alstublieft', 'contant', 'pinnen graag', 'ik wil graag pinnen'] },
    { a: 'Wilt u de bon?', en: 'Do you want the receipt?', go: 'Answer.', ex: 'Nee, dank u', ok: ['nee', 'ja', 'nee dank u wel', 'ja graag', 'ja alstublieft'] }
  ] } },

{ n: 19, topic: 'Likes', split: 3,
  note: 'lekker is for food, weather, naps, nearly anything pleasant.',
  items: [
    ['Ik vind het leuk', 'I like it', 'Literally "I find it nice".', { enOk: ['i like it'] }],
    ['Ik vind het niet leuk', "I don't like it", 'Add niet before leuk.', { enOk: ["i don't like it", 'i do not like it', 'do not like', "don't like"] }],
    ['lekker', 'tasty, or nice', 'Short e, like "wrecker".', { enOk: ['tasty', 'nice', 'delicious'] }],
    ['Dat is lekker', "That's tasty", 'Say this and any Dutch host will like you.', { enOk: ['tasty', 'nice', 'delicious'] }],
    ['Ik hou van kaas', 'I love cheese', 'hou sounds like "how".', { acc: ['ik hou van *', 'ik houd van *'] }],
    ['Wat vind jij leuk?', 'What do you like?', 'vind sounds like "fint".']
  ],
  role: { title: 'What do you like?', who: 'Friend', turns: [
    { a: 'Proef deze kaas eens!', en: 'Try this cheese!', go: "Say that's tasty.", ex: 'Dat is lekker', ok: ['lekker', 'heel lekker', 'mmm lekker'] },
    { a: 'Hou jij van kaas?', en: 'Do you love cheese?', go: 'Say yes, you love cheese.', ex: 'Ja, ik hou van kaas', ok: ['ja', 'nee', 'ik hou van *', 'ik houd van kaas'] },
    { a: 'En Amsterdam? Vind je het leuk?', en: 'And Amsterdam? Do you like it?', go: 'Say you like it, or you don\'t.', ex: 'Ja, ik vind het leuk', ok: ['ja', 'nee', 'ik vind het leuk', 'ik vind het niet leuk', 'ik hou van amsterdam'] }
  ] } },

{ n: 20, topic: 'Review: out and about', review: [16, 19],
  note: 'Nothing new this week. In session 3 you pay at Albert Heijn, then ask a stranger the way.',
  role: { title: 'Shop, then station', who: 'Cashier, then a stranger', turns: [
    { a: 'Goedenavond! Heeft u een Bonuskaart?', en: 'Good evening! Do you have a Bonus card?', go: 'Answer.', ex: 'Nee, dank u', ok: ['ja', 'nee', 'nee sorry'] },
    { a: 'Pinnen of contant?', en: 'Card or cash?', go: 'Say card.', ex: 'Pinnen', ok: ['contant', 'pinnen alstublieft', 'pinnen graag'] },
    { a: 'Wilt u de bon?', en: 'Do you want the receipt?', go: 'Say no, thanks.', ex: 'Nee, dank u', ok: ['nee', 'ja', 'nee dank u wel', 'ja graag'] },
    { a: 'Hallo. Zoek je iets?', en: 'Hello. Are you looking for something? (You are outside now.)', go: 'Ask where the station is.', ex: 'Waar is het station?', ok: ['waar is *', 'ja waar is het station'] },
    { a: 'Rechtdoor, en dan rechts.', en: 'Straight on, then right.', go: 'Say thank you.', ex: 'Dank je wel', ok: ['bedankt', 'dank u wel', 'dank u'] }
  ] } },

{ n: 21, topic: 'Questions', split: 3,
  note: 'Six little words. Put one at the start and you can ask nearly anything.',
  items: [
    ['wat', 'what', 'Short a, like "vat" with a softer start.'],
    ['wie', 'who', 'Sounds like "vee". It means who, not we.'],
    ['waar', 'where', 'Long a: "vahr".'],
    ['wanneer', 'when', 'Stress the end: wan-NEER, like "wan-nair".'],
    ['hoe', 'how', 'Sounds like English "who", but it means how. Sorry.'],
    ['waarom', 'why', 'Stress the end: waar-OM.']
  ],
  role: { title: 'Twenty questions', who: 'Friend', turns: [
    { a: 'Hoe gaat het?', en: 'How are you?', go: 'Say good.', ex: 'Goed', ok: ['goed dank je wel', 'het gaat goed', 'heel goed', 'ik ben moe', 'ik ben blij'] },
    { a: 'Wat drink jij?', en: 'What do you drink?', go: 'Name a drink.', ex: 'Ik drink koffie', ok: ['ik drink *', 'koffie', 'thee', 'water', 'wijn', 'bier'] },
    { a: 'Waar woon jij?', en: 'Where do you live?', go: 'Answer.', ex: 'Ik woon in Amsterdam', ok: ['in amsterdam', 'amsterdam'] },
    { a: 'Wanneer eet jij?', en: 'When do you eat?', go: 'Give a time, or say later.', ex: 'Om vijf uur', ok: ['om * uur', 'straks', 'nu', 'ik eet om *', 'om 5:00', 'om 17:00'] },
    { a: 'Waarom leer jij Nederlands?', en: 'Why are you learning Dutch?', go: 'Say you live in Amsterdam.', ex: 'Ik woon in Amsterdam', ok: ['ik vind het leuk', 'ik hou van *'] }
  ] } },

{ n: 22, topic: 'Weather', split: 3,
  note: 'The national sport. An Irish person should feel right at home.',
  items: [
    ['Het regent', "It's raining", 'Sounds like "het RAY-chent".', { enOk: ['raining', 'rains'] }],
    ['Het is koud', "It's cold", 'koud sounds like "kowt".', { enOk: ['cold'] }],
    ['Het is warm', "It's warm", 'You can hear a tiny extra vowel: "war-um".', { enOk: ['warm'] }],
    ['Het waait', "It's windy", 'waait sounds like "wah-eet", said fast.', { enOk: ['windy', 'wind'] }],
    ['Mooi weer vandaag', 'Nice weather today', 'mooi rhymes with a stretched-out "boy".', { enOk: ['nice weather', 'good weather', 'beautiful weather'] }],
    ['Wat een weer!', 'What weather!', 'Works for good and terrible weather.', { enOk: ['what weather'] }]
  ],
  role: { title: 'At the coffee machine', who: 'Colleague', turns: [
    { a: 'Brr! Het is koud, hè?', en: "Brr! It's cold, isn't it?", go: "Agree. Say yes, it's cold.", ex: 'Ja, het is koud', ok: ['ja', 'het is koud', 'heel koud', 'ja heel koud'] },
    { a: 'Regent het nu?', en: 'Is it raining now?', go: "Say yes, it's raining.", ex: 'Ja, het regent', ok: ['ja', 'nee', 'het regent'] },
    { a: 'En het waait ook.', en: "And it's windy too.", go: 'Have a moan about it.', ex: 'Wat een weer!', ok: ['ja', 'het waait', 'ja wat een weer'] }
  ] } },

{ n: 23, topic: 'Your day', split: 3,
  note: 'With these you can describe a whole working day.',
  items: [
    ['Ik werk', 'I work', 'You can hear a tiny extra vowel: "wer-uk".'],
    ['Ik werk van negen tot zes', 'I work nine to six', 'van is from, tot is until.', { acc: ['ik werk van 9:00 tot 18:00', 'ik werk van 9:00 tot 6:00'], enOk: ['nine to six', '9 to 6', '9 till 6', 'nine till six', '9 until 6'] }],
    ['Ik ga naar mijn werk', "I'm going to work", 'naar sounds like "nahr".', { acc: ['ik ga naar werk', 'ik ga naar het werk'], enOk: ['going to work', 'go to work'] }],
    ['Ik ga naar huis', "I'm going home", 'huis has the ui sound from week 3.', { enOk: ['going home', 'go home'] }],
    ['Ik kook', 'I cook', 'kook sounds like "coke".', { enOk: ['cook', 'cooking'] }],
    ['Ik slaap', 'I sleep', 'Long a: "slahp".', { enOk: ['sleep', 'sleeping'] }]
  ],
  role: { title: 'How was your day?', who: 'Neighbour', turns: [
    { a: 'Goedemorgen! Ga je naar je werk?', en: 'Good morning! Are you going to work?', go: "Say yes, you're going to work.", ex: 'Ja, ik ga naar mijn werk', ok: ['ja', 'ik ga naar mijn werk', 'ik ga naar werk', 'nee'] },
    { a: 'Hoe laat werk je?', en: 'What time do you work?', go: 'Say you work nine to six.', ex: 'Ik werk van negen tot zes', ok: ['van negen tot zes', 'negen tot zes', 'van 9:00 tot 18:00', 'ik werk van *'] },
    { a: 'En wat doe je om zes uur?', en: 'And what do you do at six?', go: "Say you're going home.", ex: 'Ik ga naar huis', ok: ['naar huis', 'ik kook', 'ik eet *'] }
  ] } },

{ n: 24, topic: 'Final review', review: [21, 23], reviewAll: true,
  note: 'Nothing new. Session 3 is a proper little chat with a new colleague.',
  role: { title: 'A new colleague', who: 'Bram', turns: [
    { a: 'Goedemorgen! Ik heet Bram. Hoe heet jij?', en: "Good morning! I'm called Bram. What's your name?", go: 'Introduce yourself.', ex: 'Hoi, ik heet {name}', ok: ['ik heet *', 'ik ben *', '{name}', 'goedemorgen ik heet *', 'hallo ik heet *', 'hoi ik heet *'] },
    { a: 'Leuk je te ontmoeten! Waar kom jij vandaan?', en: 'Nice to meet you! Where are you from?', go: 'Answer.', ex: 'Ik kom uit Ierland', ok: ['ierland', 'uit ierland', 'ik ben iers'] },
    { a: 'Leuk! En vind je Amsterdam leuk?', en: 'Nice! And do you like Amsterdam?', go: 'Answer.', ex: 'Ja, ik vind het leuk', ok: ['ja', 'nee', 'ik vind het leuk', 'ik hou van *', 'ik vind het niet leuk'] },
    { a: 'Heb jij huisdieren?', en: 'Do you have pets?', go: 'Tell him about the cats.', ex: 'Ja, ik heb twee katten', ok: ['ja', 'ik heb twee katten', 'twee katten'] },
    { a: 'Hoe laat ga jij naar huis?', en: 'What time are you going home?', go: 'Say at six.', ex: 'Om zes uur', ok: ['om * uur', 'zes uur', 'om 6:00', 'om 18:00', 'ik ga om *'] },
    { a: 'Het regent, hè?', en: "It's raining, isn't it?", go: 'Moan about the weather.', ex: 'Ja, wat een weer!', ok: ['ja', 'wat een weer', 'het regent', 'ja het regent', 'het is koud'] },
    { a: 'Tot morgen!', en: 'See you tomorrow!', go: 'Say goodbye.', ex: 'Tot morgen', ok: ['doei', 'tot ziens', 'doeg'] }
  ] } }
];
if (typeof module !== 'undefined') module.exports = { WEEKS, STAGES };
