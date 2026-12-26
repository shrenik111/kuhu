# Person 1: sound, server and team lead

You have Claude Pro, so you build the parts that everything else needs, and you keep `main` working.

## First

1. **Push the starting code** to the empty private repository, in steps (see the end of this page). Then invite persons 2 and 3: Settings, Collaborators, "Add people".
2. **Put it live.** This gives everyone an https link, which phones need before they allow the microphone.
   1. Sign in at [render.com](https://render.com) with GitHub.
   2. Press New, then Blueprint, and choose `kuhu`. It reads `render.yaml` by itself, and makes the website and its database.
   3. Everything we need is free. If Render asks for card details, stop and ask in the group.
   4. Open the link and check a notice. Put the link at the top of the README and push by 9:30 AM on Monday.
3. **Merge the others' pull requests.** Wait for the green tick, read the change, then press "Merge pull request" with "Create a merge commit". That keeps each person's name on their work.
4. **Once it is live, do the whole round once:** write, approve, play, listen.

## Monday

- **By 12:30 PM and 4 PM: who was in the room.** A new high chirp every few seconds, and a list of who heard it. The rules:
  - Only the live microphone counts. The attendance page has no file button, no text box and no code to type.
  - No screen ever shows the code, and the server refuses old codes.
  - One phone can mark only one student.
  - Use the high chirp, not the normal one, and test it over a live WhatsApp call. If it gets through, try this: a call adds a delay, so flag phones that hear each chirp later than the rest of the class.
- **By 12:30 PM: questions to the office,** on the server, so that Person 2 can build the button.
- **From 4 PM: the cab split**, if everything before it works.
- **8 PM: stop new features.** Check the README, then record the video together.

The free server falls asleep after 15 minutes without visitors, and then needs about a minute to wake up. Judges may open the link at any time, so on Monday we set up a free uptime checker that visits it every 10 minutes. Render deletes free databases 30 days after they are made. That is in late January, after the final.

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

## Pushing the starting code

Claude Code can do this for you. To do it yourself, run these from the `kuhu` folder. The address in the third line keeps your real email out of the public history. Two of the messages name Claude as co-author. The README is the full list of what AI was used for.

```bash
AI="Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
git init -b main
git config user.email "144717101+shrenik111@users.noreply.github.com"
git add package.json package-lock.json .npmrc .gitignore tsconfig.json vite.config.ts .devcontainer .github render.yaml
git commit -m "Set up the project"
git add shared
git commit -m "Add codes, chirps and seals, with tests" -m "$AI"
git add server
git commit -m "Add the server: notices, approval and sign-in" -m "$AI"
git add web/index.html web/public web/src/theme.css web/src/ui web/src/sound web/src/api.ts web/src/hooks.tsx web/src/words.ts
git commit -m "Add the look of the site and the sound code"
git add web
git commit -m "Add the pages"
git add .
git commit -m "Write the README, the plan and our tasks"
git remote add origin https://github.com/shrenik111/kuhu.git
git push -u origin main
```
