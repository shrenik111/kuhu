# Kuhu

**Hear a chirp, see the real notice.**

**[Watch the demo video](https://youtu.be/o-3tndx3nV0)** (3 and a half minutes)

## Try it: [kuhu-notices.onrender.com](https://kuhu-notices.onrender.com)

1. On a laptop, open [this notice](https://kuhu-notices.onrender.com/play/K7QX2MD5) and press Play.
2. On a phone, open the site, tap Listen and hold the phone near the laptop.
3. To post a notice yourself, press "Sign in" and tap one of the sample people.
4. For attendance, sign in on the laptop as Meera V and press "Take attendance". On the phone, tap Listen. When it hears the class, pick a student.
5. For a quiz in airplane mode, open "Stacks and queues" on the laptop and scan its QR code with the phone. Tap "Get ready", turn on airplane mode, then start the quiz on the laptop.

Only one device? Paste this changed copy of the notice on the front page, and Kuhu shows what somebody changed:

```text
The mid-semester exams for all second-year students will start on Monday, 25 January 2027. Room lists will be on the Exam Branch board by 15 January. Every exam runs from 2 PM to 4 PM.
```

Or paste this rumour. Students asked about it, and the Exam Branch answered that it did not send it:

```text
URGENT!! Hall tickets will be given only after paying a fine of ₹200 to your class representative. Today is the last day. Share in all groups.
```

The quiz works on one laptop too. Sign in as the student in a private window, and take that window offline in the browser's developer tools (Network, then Offline). The code to type is on the teacher's page, under "A phone hears nothing?".

Everybody can sign in to this demo, so somebody may have changed it before you. To get the samples back, sign in as the admin (Leela B), scroll to the end of the page and press "Start the demo fresh".

## Why

College notices travel as WhatsApp forwards. Anyone can edit one, and nobody can tell which copy is real or still up to date. Kuhu gives every notice its own short sound, a chirp. Play the chirp near a phone, and the phone shows the original notice from the office that wrote it.

"Kuhu" is the call of the koel. You know the bird by its call, and a real notice by its chirp.

Built for Dev Duel, Elan & nVision 2027, IIT Hyderabad.
Theme: replacing the campus workflows that run on WhatsApp groups and Google Forms.

**The workflow we chose:** official notices, from the clerk who writes one to the student who wants to know if it is true. The same sound also takes attendance, because a chirp proves that a phone is in the room. And it opens a quiz on phones that are offline, because sound needs no internet.

## How it works

1. An office writes a notice. It stays hidden until a second person in that office approves it.
2. Kuhu gives the notice a code and turns the code into a chirp, about two and a half seconds long.
3. The office plays the chirp on a speaker, or puts it at the start of a voice note.
4. A student opens Kuhu and taps Listen. The phone hears the code and shows the original notice, its seal, and any later change.

Checking a notice needs no login. When nobody can play the sound, students can open the voice note as a file, type the 8-character code, or paste the text they received. Kuhu then finds the notice it was copied from and marks every word that was changed.

The phone remembers which notices it has checked. When one of them changes later, the front page says so.

### When no office has posted it

Kuhu says "We can't confirm this", never "fake". The student can then ask an office with one tap.

1. The same message from forty students is one question, so the office answers once and everybody sees the answer.
2. One person in the office can say "We did not send this". Nobody can say "yes, this is true". For that, the office posts a real notice, and a second person approves it.
3. Offices don't see who asked. If nobody answers for a day, the question turns red.

### Attendance

A Google Form for attendance can be filled in from home. In Kuhu, the phone has to be in the room.

1. The teacher presses "Take attendance". The laptop plays a new chirp every 3 seconds.
2. Students tap Listen. A phone that hears three different chirps is counted. If it misses none, that takes about 8 seconds.
3. The teacher sees the class fill up, counts the heads, and changes marks by hand where a phone was empty or came without its owner.

Only live sound counts. A code works for 6 seconds, so a recording comes too late, and nobody can open a file or type a code. One phone counts for one student. A friend's phone in someone's pocket still counts, so the teacher compares the marks with the heads and gets a list of what looks odd.

The classes and their students are sample data. There is no page to add a class yet.

### A quiz in airplane mode

Anyone can answer a Google Forms quiz with ChatGPT. In Kuhu, the questions are open only while the phone is offline.

1. Phones get the questions before the quiz, but locked. Then everybody turns on airplane mode.
2. The teacher's laptop plays a chirp. It carries the key, and it reaches a phone that has no internet.
3. If a phone goes online, its questions disappear and the teacher sees it. When the time is over, the students go online and their answers are sent.

This stops the easy way to cheat, not every way. A second phone in a pocket still works, so the teacher keeps an eye on the room, as in every test.

### Architecture

```mermaid
flowchart LR
  laptop["Laptop of an office or a teacher"]
  phone["Phone of a student"]
  server["Our server: Node.js and Express"]
  db[("Postgres")]
  laptop -->|"chirp: sound only"| phone
  laptop <-->|HTTPS| server
  phone <-->|HTTPS| server
  server <-->|SQL| db
```

- **The chirp carries only a code.** The phone turns the sound into the code by itself and asks our server for the notice. So a copied chirp can only lead back to the real notice.
- **The server makes the decisions:** who may approve a notice, which phones count, and whether answers came too late. The website shows the result.
- **The database guards the rules too.** It refuses a notice that its own writer approved, and a second student on the same phone. So two people who press at the same moment can't break a rule.
- **Every rule is written once.** The codes, the message check and the rules of attendance and quizzes are in `shared/`, and both the website and the server use them.

More detail: [the project on two pages (PDF)](docs/Kuhu-documentation.pdf), [how it works](docs/HOW_IT_WORKS.md), [questions and honest limits](docs/QUESTIONS.md), [the API](docs/CONTRACT.md), [sound test results](docs/SOUND_TEST.md).

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.18 or newer. Nothing else: the database runs inside Node.

```bash
npm install
npm run dev
```

Open http://localhost:5173 and type the code `K7QX-2MD5`. To post notices or take attendance, press "Sign in" and tap one of the sample people.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the website and the server on this computer |
| `npm run dev:phone` | The same, on https, so phones on the same Wi-Fi can use their microphone |
| `npm test` | Runs all tests |
| `npm run check` | Looks for type mistakes |
| `npm run build`, then `npm start` | Builds and runs it the way the live site does |
| `npm run reset` | Clears the database on this computer. Stop the site first |

To use a Postgres server instead of the built-in database, set `DATABASE_URL`.

## Built with

- **Website:** React, TypeScript and Tailwind CSS, built with Vite
- **Server:** our own Node.js and Express API
- **Database:** Postgres. On our laptops it runs inside Node (PGlite)
- **Sound:** ggwave turns a short text into tones and back. The koel call, the check letters, the seals, the listening code, the message check and the rules of attendance and quizzes are ours
- **Lock on quiz questions:** AES-GCM and PBKDF2, which every browser has built in

```
shared/   codes, chirps, seals, the message check and the rules of attendance and quizzes, used by both sides
server/   the API, the database tables and the sample college
web/      the website
docs/     how it works, the API and our plan
```

## AI tools we used

| Tool | Used by | For |
|---|---|---|
| Claude Code (Claude Opus 5.6) | Person 1 | Wrote the first version of the sound code, message check, attendance, quiz, server, database, design, screens, tests and documents, from our idea and our decisions. Also wrote the prompts that persons 2 and 3 start from, and cut the demo video from our recordings |
| ChatGPT | Persons 2 and 3 | Wrote their parts of the website from these prompts, such as the language buttons and the notice form in three languages, and explained the code to them |

Each person also keeps a list of what they used AI for: [person 1](docs/ai-usage/person-1.md), [person 2](docs/ai-usage/person-2.md), [person 3](docs/ai-usage/person-3.md), [person 4](docs/ai-usage/person-4.md).

## Credits

- [ggwave](https://github.com/ggerganov/ggwave) by Georgi Gerganov (MIT)
- [Anek](https://github.com/EkType/Anek) typeface by Ek Type, through Fontsource (SIL Open Font License 1.1)
- React, React Router, Vite and its plugins, Tailwind CSS, Express, node-postgres and concurrently (MIT)
- [uqr](https://github.com/unjs/uqr) by Anthony Fu, for the QR codes. It uses the QR code generator of Project Nayuki (MIT)
- PGlite and TypeScript (Apache 2.0)

Koelwood College, its people and its notices are made up.
