# Person 4: sound tests, trying to break Kuhu, and the video

You check that Kuhu works in the real world, and you lead the demo video. The sound is our main idea, and so far it has been tested only between a Mac and one phone.

First read [the team guide](../TEAM_GUIDE.md). You can start job 1 right after that. For job 3, [set up your laptop](setup.md).

## Your jobs, in order

### 1. Sound tests on two real phones (tonight)

You need two phones and no code. Open https://kuhu-notices.onrender.com/sound-test on both. The page tells you what to do.

Write every result into [SOUND_TEST.md](../SOUND_TEST.md), also the bad ones. **Tell Person 1 at once if the normal chirp gets less than 8 out of 10 in a quiet room.** Also test one real WhatsApp voice note: record a chirp, send it, save it on the other phone and open it in Kuhu.

Then try **attendance** and **the quiz in airplane mode** with a laptop and every phone you can find. The steps are at the end of [SOUND_TEST.md](../SOUND_TEST.md). Both worked with one phone. Nobody has tried them with several phones at once, so this is the most useful test of all.

**Film these tests with a second phone.** They are the best shots of the video, so you do two jobs at once. How to film them is in [the video guide](../VIDEO.md).

Push it with the branch name `p4-sound-test`. You can also edit the file on the GitHub website: press the pencil, then "Commit changes", then "Create a new branch".

### 2. Find two readers

AI wrote the Hindi and Telugu in our sample notices, and AI translations can be wrong. Ask someone who reads Hindi and someone who reads Telugu to check the exam notice and the bus notice. Fix what they say in `server/src/sample/notices.ts`.

### 3. Test the QR code

Someone in the room may not have Kuhu open yet. A QR code takes them to the site. Open [a play page](https://kuhu-notices.onrender.com/play/K7QX2MD5) on a laptop and scan the code with two different phones. How far away does it still work? Do the same on the attendance page.

### 4. Try to break Kuhu

Use the live site like a careless or dishonest person: wrong codes, very long texts, pressing a button twice, going offline, or asking an office about the same rumour from several phones at once. Send Person 1 what you did, what you expected and what happened.

### 5. Lead the video

Everything is in [the video guide](../VIDEO.md): the scenes, the words to speak, how to keep small text sharp on YouTube, and short tutorials. Persons 2 and 3 help with the scenes that show their own parts. Use only our made-up names.

## Files to learn

| File | What it does |
|---|---|
| `web/src/theme.css` | Our colours, letters and movements |
| `web/src/ui/Seal.tsx` | The round stamp on a notice |
| `web/src/ui/QrCode.tsx` | The QR code with our koel in the middle |
| `web/src/ui/SealDial.tsx` | The big circle that moves with the sound |
| `server/src/limit.ts` | Stops someone who tries too often, such as guessing passwords |
| `server/test/notices.test.ts` | Tests that check the server's rules |
| `render.yaml` | Tells Render how to run the site |

## Be ready to explain

- Why test with real phones? On a computer the sound is perfect. Real speakers and rooms are not, and we want honest numbers.
- What do the seal's 30 lines show? The 30 tones of the chirp. The seal is a picture of the sound, not the proof.
- Why does each sample notice have a fixed id? So a chirp we recorded still works after the data is cleared.
- What stops password guessing? Ten wrong tries, then a 15-minute wait.
- Why does the QR code still work with a bird in the middle? It can repair a quarter of its squares. And it only opens our site: it never proves a notice, because anyone can print a QR code that opens another website.
