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

- **Send the prompts, one at a time.** The order is in [the plan](../PLAN.md). Copy each approved prompt into the task sheet too.
- **Merge the others' pull requests.** Wait for the green tick, read the change, then press "Merge pull request" with "Create a merge commit". That keeps each person's name on their work.
- **Who was in the room.** A new high chirp every few seconds, and a list of who heard it. The rules:
  - Only the live microphone counts. The attendance page has no file button, no text box and no code to type.
  - No screen ever shows the code, and the server refuses old codes.
  - One phone can mark only one student.
  - One chirp is not enough: a phone has to hear three different ones. In [our test](../SOUND_TEST.md), 1 of 30 normal chirps got through a WhatsApp video call.
  - Use the high chirp first, because voice notes lose it and it disturbs the class less. Students may still hear a faint whistle. If some phones can't hear it, use the normal one, because calls block nearly all of those too. If too many get through a call, try this: a call adds a delay, so flag phones that hear each chirp later than the rest of the class.
- **Questions to the office,** on the server, so that Person 2 can build the button.
- **Tuesday, 3 PM: stop new features.** Check the README, then record the video together.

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
| `shared/src/compare.ts` | How do you know a message was changed? | We line up its words with the notice, the way biologists line up DNA. Greetings around it are ignored, and every other difference is marked |
| `shared/src/seal.ts` | What is the seal for? | It is the chirp made visible: 30 tones, 30 lines. The proof is the server's answer, not the picture |
