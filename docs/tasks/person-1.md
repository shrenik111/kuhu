# Person 1: sound, server and team lead

You have Claude Pro, so you build the parts that everything else needs, and you keep `main` working.

## First: put it live

This gives everyone an https link, which phones need before they allow the microphone. Without a live link we are not judged.

1. Sign in at [render.com](https://render.com) with GitHub.
2. Press New, then Blueprint, and choose `kuhu`. It reads `render.yaml` by itself, and makes the website and its database.
3. Everything we need is free. If Render asks for card details, stop and ask in the group.
4. Open the link and do the whole round once: write, approve, play, listen.
5. Put the link at the top of the README and push it.

## Then

- **Send the prompts, one at a time.** The order is in [the plan](../PLAN.md).
- **Merge the others' pull requests.** Wait for the green tick, read the change, then press "Merge pull request" with "Create a merge commit". That keeps each person's name on their work.
- **Who was in the room.** It is built, and its rules are in [part 7 of the guide](../TEAM_GUIDE.md). It worked with one real phone. Try it with several, then with a friend on a video call. If too many chirps get through a call, try this: a call adds a delay, so flag phones that report each chirp later than the rest of the class. The database already keeps the time of every report.
- **Ask the office.** The server and the pages around it are built. Person 3 adds what the office sees, and Person 2 adds what the student sees.
- **The quiz in airplane mode.** It is built, and its rules are in [part 8 of the guide](../TEAM_GUIDE.md). It worked on one real phone. Still to try: is the page still there after a reload in airplane mode?
- **A fresh demo.** Sign in as the admin, scroll to the end of the page and press "Start the demo fresh". Do this before we film, before we submit, and once a day until the final.
- **Tuesday, 1 PM: stop new features.** Check the README, then record the video together.

The free server falls asleep after 15 minutes without visitors, and then needs about a minute to wake up. Judges may open the link at any time, so our server visits its own address every 10 minutes and stays awake (see `server/src/index.ts`). Render deletes free databases 30 days after they are made. That is in late January, after the final.

## Using your AI tools

- **Claude Pro (Claude Code):** all main code, tests and reviews of the others' pull requests.
- **Gemini Pro:** a second opinion on Hindi and Telugu, and practice questions from a "judge".
- **ChatGPT:** small questions, when Claude has reached its limit.

## Be ready to explain

Read these files in this order. They are short.

| File | A judge may ask | The short answer |
|---|---|---|
| `shared/src/code.ts` | Why 8 characters? | 6 are random, a billion choices. 2 catch mistakes: any one or two wrong letters |
| `shared/src/chirp.ts` | Did you invent the sound code? | No. ggwave turns text into tones. We found that it misses nearly every chirp at 44,100 samples a second when blocks are small, and fixed that |
| `server/src/schema.sql` | What if your code has a bug? | The tables themselves refuse self-approval and two waiting versions |
| `server/src/notices.ts` | Two people approve at once? | One database step, "approve only if it is still waiting". The second one gets a clear message |
| `server/src/attendance.ts` | What stops a friend at home? | A code works for 6 seconds, and a phone needs three different ones out of six in a row. One phone counts for one student |
| `shared/src/quiz.ts` | Can a student read the questions before the quiz? | No. They are locked, and the key is made from the code in the chirp. Our server gives that code out only after the start |
| `server/src/quiz.ts` | How do you know that a phone went online? | The page calls our server all the time. If a call gets through while the questions are open, that call is the proof |
| `server/src/questions.ts` | Why can one person say no, but nobody can say yes? | A wrong "no" can be taken back. A "yes" from one stolen account would make a fake look real, so a "yes" has to be a notice, and that needs two people |
| `shared/src/compare.ts` | How do you know a message was changed? | We line up its words with the notice, the way biologists line up DNA. Greetings around it are ignored, and every other difference is marked |
| `shared/src/seal.ts` | What is the seal for? | It is the chirp made visible: 30 tones, 30 lines. The proof is the server's answer, not the picture |
