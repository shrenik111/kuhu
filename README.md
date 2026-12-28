# Kuhu

**Hear a chirp, see the real notice.**

## Try it: [kuhu-notices.onrender.com](https://kuhu-notices.onrender.com)

1. On a laptop, open [this notice](https://kuhu-notices.onrender.com/play/K7QX2MD5) and press Play.
2. On a phone, open the site, tap Listen and hold the phone near the laptop.
3. To post a notice yourself, press "Office sign in" and tap one of the sample people.

Only one device? Paste this changed copy of the notice on the front page, and Kuhu shows what somebody changed:

```text
The mid-semester exams for all second-year students will start on Monday, 25 January 2027. Room lists will be on the Exam Branch board by 15 January. Every exam runs from 2 PM to 4 PM.
```

## Why

College notices travel as WhatsApp forwards. Anyone can edit one, and nobody can tell which copy is real or still up to date. Kuhu gives every notice its own short sound, a chirp. Play the chirp near a phone, and the phone shows the original notice from the office that wrote it.

"Kuhu" is the call of the koel. You know the bird by its call, and a real notice by its chirp.

Built for Dev Duel, Elan & nVision 2027, IIT Hyderabad.
Theme: replacing the campus workflows that run on WhatsApp groups and Google Forms.

**The workflow we chose:** official notices, from the clerk who writes one to the student who wants to know if it is true.

## How it works

1. An office writes a notice. It stays hidden until a second person in that office approves it.
2. Kuhu gives the notice a code and turns the code into a chirp, about two and a half seconds long.
3. The office plays the chirp on a speaker, or puts it at the start of a voice note.
4. A student opens Kuhu and taps Listen. The phone hears the code and shows the original notice, its seal, and any later change.

There is no login for students. When nobody can play the sound, students can open the voice note as a file, type the 8-character code, or paste the text they received. Kuhu then finds the notice it was copied from and marks every word that was changed.

More detail: [how it works](docs/HOW_IT_WORKS.md), [questions and honest limits](docs/QUESTIONS.md), [the API](docs/CONTRACT.md), [sound test results](docs/SOUND_TEST.md).

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.18 or newer. Nothing else: the database runs inside Node.

```bash
npm install
npm run dev
```

Open http://localhost:5173 and type the code `K7QX-2MD5`. To post notices, press "Office sign in" and tap one of the sample people.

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
- **Sound:** ggwave turns a short text into tones and back. The koel call, the check letters, the seals, the listening code and the message check are ours

```
shared/   codes, chirps, seals and the message check, used by both sides
server/   the API, the database tables and the sample college
web/      the website
docs/     how it works, the API and our plan
```

## AI tools we used

| Tool | Used by | For |
|---|---|---|
| Claude Code (Claude Opus 5.6) | Person 1 | Wrote the first version of the sound code, message check, server, database, design, screens, tests and documents, from our idea and our decisions. Also wrote the prompts that persons 2 and 3 start from |

Each person also keeps a list of what they used AI for: [person 1](docs/ai-usage/person-1.md), [person 2](docs/ai-usage/person-2.md), [person 3](docs/ai-usage/person-3.md), [person 4](docs/ai-usage/person-4.md).

## Credits

- [ggwave](https://github.com/ggerganov/ggwave) by Georgi Gerganov (MIT)
- [Anek](https://github.com/EkType/Anek) typeface by Ek Type, through Fontsource (SIL Open Font License 1.1)
- React, React Router, Vite and its plugins, Tailwind CSS, Express, node-postgres and concurrently (MIT)
- PGlite and TypeScript (Apache 2.0)

Koelwood College, its people and its notices are made up.
