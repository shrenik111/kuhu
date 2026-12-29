# Kuhu, explained from start to end

For everyone in the team. Read it once before you start. It takes about 15 minutes, and after that you should be able to explain Kuhu to someone who has never heard of it.

## 1. The idea in one minute

College notices travel as WhatsApp forwards. Anyone can edit a forward before sending it on, so nobody can tell which copy is real, or whether it is still the latest one.

Kuhu gives every notice its own short sound, called a **chirp**. Play the chirp near a phone that has Kuhu open, and the phone shows the original notice from the office that wrote it.

So Kuhu answers one question: **is this notice real, and is it still the latest version?**

"Kuhu" is the call of the koel. You know the bird by its call, and a real notice by its chirp.

It is **a website, not an app**. One link works on iPhones, Android phones and the judges' laptops. Students install nothing, and need no account to check a notice.

## 2. The problem

- **Fakes happen.** In April 2022, Osmania University had to [warn students about a fake exam circular](https://telanganatoday.com/hyderabad-osmania-university-issues-alert-on-fake-exam-circular).
- **Old copies stay around.** When an exam date changes, the first message is still in every group.
- **Checking takes work.** A student has to call the office, or find the right page on the college website and compare.

The hackathon asks for one campus workflow that runs on WhatsApp groups or Google Forms today. Ours is **official notices**, from the clerk who writes one to the student who wants to know if it is true.

Three kinds of people use Kuhu: clerks who write notices, heads of offices who approve them, and students who check them.

## 3. One notice, from start to end

Everyone here is made up. They are the sample people in our demo.

1. **Write.** Kavya, a clerk in the Exam Branch, writes that the exams start on 11 January. Students can't see it yet.
2. **Approve.** Suresh, the head of the Exam Branch, reads it and approves it. Nobody can approve their own notice, so one stolen account is not enough to post a fake.
3. **Play.** Kuhu has given the notice a code, `K7QX-2MD5`, and turned the code into a chirp. The office plays it in class, in the hostel or on the bus, or sends it as a voice note.
4. **Check.** Arjun, a student, opens Kuhu and taps Listen. The phone hears the chirp and shows the original notice.
5. **Change.** The exams move to 18 January. Kavya writes the new words and Suresh approves them. The chirp stays the same, so even an old voice note now leads to the new date.
6. **Withdraw.** If a notice was a mistake, the head takes it back and gives a reason. Everyone who checks the notice can read that reason.

The top of the page answers the student by its colour:

| Colour | The page says | What it means |
|---|---|---|
| Violet | This notice is real | An office posted it and it still stands. If the words were changed, the page says so |
| Red | This notice was withdrawn | The office took it back |
| Black | We can't confirm this notice | No office posted it in Kuhu. We never call it fake, because that office may simply not use Kuhu |

## 4. How the sound works

**A chirp carries only the code, never the notice.** The words always come from our own server. If you remember one thing from this page, remember this. It is why copying a chirp does no harm.

- **The code** has 8 characters. The first 6 are random, which gives about a billion possible codes. The last 2 are worked out from the first 6. If noise changes one or two characters, they no longer match, and the phone keeps listening instead of showing the wrong notice.
- **The chirp** starts with a short koel call. Then the code plays as tones. Together they take about two and a half seconds.
- **It plays three times,** because in a noisy place one play is easy to miss.
- **There are two kinds.** The normal chirp is easy to hear, and it survives being squeezed like a WhatsApp voice note. The high chirp is lost in voice notes. Many older people can't hear it, but students may notice a faint, high whistle. We keep it for attendance (part 7).
- **The seal** is the round stamp on every notice. It has 30 lines, one for each tone of the chirp. It is a picture of the sound, not the proof. The proof is the answer from our server.

**What we made ourselves:** the koel call, the code with its check characters, the seal, the part that listens, the approval steps and the message check.

**What we did not make:** turning text into tones and back. A free library called [ggwave](https://github.com/ggerganov/ggwave) does that, and our README names it. Never tell a judge that we invented this part.

## 5. How a student can check a notice

| What they have | What they do |
|---|---|
| Someone is playing the chirp | Tap **Listen** |
| A voice note on the same phone | Open the file in Kuhu, because a phone can't listen to itself |
| A code on paper | Type the code |
| Only the forwarded text | Paste it |

**Sound comes first.** Pasting is the backup for a student at home, when nobody is there to play the chirp. That is why it sits below the Listen button.

When someone pastes a text, Kuhu finds the notice it was copied from. Then it marks every word that was changed, added or left out, and ignores greetings around the notice. If no office posted anything like it, Kuhu says that it can't confirm the message, and shows the closest notices if there are any.

### When no office has posted it

The student taps an office, and the message goes there. The office doesn't see who asked.

1. **One question for everybody.** If forty students send the same message, the office sees it once, with "40 people asked".
2. **One answer for everybody.** The office presses "We did not send this". The page turns red for everyone who checks that message, and a button sends the answer back to the group.
3. **There is no "yes" button.** If the message is true, the office writes a notice, and a second person approves it. Otherwise one stolen account could make a fake look real.

An office can also pass a question on, or close a joke. If nobody answers for a day, the question turns red for the office, and the student is told to ask in person.

### When a notice changes later

The phone remembers which notices it has checked. When one of them changes or is withdrawn, the front page says so at the top. Only the phone knows this list, so nobody needs an account.

## 6. Questions we asked ourselves

Judges will ask these too. The longer answers are in [QUESTIONS.md](QUESTIONS.md).

**Why can't the professor just say it in class?**
That reaches only the students in that room, at that moment. Hostel and bus notices never go through a class, a fake can arrive at night, and dates change after they are announced.

**What stops someone from copying a chirp?**
Nothing, and it does no harm. The copy still leads to the original notice.

**What if someone puts a real chirp on a fake message?**
The phone shows what the office really wrote, so the student sees that the message says something else.

**Can someone make a chirp for a fake notice?**
They can make the sound, but there is no notice behind it. Kuhu says "We can't confirm this notice".

**What if an office account is stolen?**
The thief can write a notice, but a second person in that office has to approve it. Even if our code had a mistake, the database would refuse it.

**What if two people press a button at the same moment?**
Only one of them counts. The other person is told what happened.

**What if the place is loud?**
Noise can hide a chirp, but it can't turn it into another notice. Holding the phone closer helps a lot, and the code can always be typed.

**Why sound, and not a QR code?**
One chirp reaches a whole room at once, and a voice note has nothing to scan. A QR code can also open any website. A chirp can only look up a code on our own server.

## 7. The second use: who was in the room

Anyone can fill in a forwarded Google Form from home. Sound can't be forwarded that easily, so Kuhu also takes attendance.

1. **Start.** Meera, the teacher, presses "Take attendance". Her laptop plays a new chirp every 3 seconds, and the projector shows the class as a circle with one white slot for each student.
2. **Listen.** Students open Kuhu and tap Listen. A phone that hears three different chirps is counted. If it misses none, that takes about 8 seconds. The phone turns violet and the student's slot fills with ink.
3. **Compare.** The chirps stop after two minutes, or when everybody is counted. Meera counts the heads and types the number. Kuhu says if it matches the marks, and lists the students to look at first.
4. **Correct.** She can mark anyone by hand, for example when a phone has no power. Kuhu keeps who changed what. Students see their own attendance on their phone, so a mistake is noticed on the same day.

| Our rule | Why |
|---|---|
| Only the live microphone counts. Files are refused, and there is no code to type | A recording or a forwarded code must never count |
| Every chirp has a new code, and our server refuses it after 6 seconds | A recording arrives too late |
| A phone has to hear three different chirps, out of six in a row | In our test, 1 of 30 chirps got through a WhatsApp video call. One lucky chirp must not be enough |
| One phone counts for only one student | Otherwise one person could mark all their friends |
| High chirps come first. If phones listen but hear none, Kuhu goes over to normal ones | Few people notice the high ones, and talking does not disturb them. But not every speaker and phone can manage them |
| The teacher compares the marks with the heads in the room | We can't stop someone from carrying a friend's phone to class |

**"Look at these first"** lists students who came with a different phone than before, whose phone heard only one or two chirps, or whose phone listened but heard nothing. That last one could be a broken microphone, or a friend trying it from home.

## 8. The third use: a quiz in airplane mode

Anyone can answer a Google Forms quiz with ChatGPT. In Kuhu, the questions are open only while the phone is offline. Sound makes that possible, because a chirp still reaches a phone that has no internet.

1. **Get ready.** Meera writes a quiz. Before it starts, every phone gets the questions, but locked. The projector shows who has them.
2. **Go offline.** Everybody turns on airplane mode. Half of the student's slot fills with ink, so Meera sees who is ready.
3. **Start.** Her laptop plays a chirp. It carries the key, and the questions open on every phone.
4. **Answer.** If a phone goes online, its questions disappear and its slot turns red.
5. **Hand in.** When the time is over, everybody goes online again and the answers are sent by themselves. Then Meera closes the quiz, and the students see their results.

| Our rule | Why |
|---|---|
| The questions are locked until the chirp, and the right answers are never in there | Nobody can look into the page and read them early |
| The page calls our server all the time. If a call gets through, the questions close | We don't believe a phone that only says it is offline |
| Every phone has its own order of questions and answers | "The second one" doesn't help a neighbour |
| The phone saves every answer and the page itself | A reload or an empty battery loses nothing |
| We say "online for 12 seconds", never "cheated" | A phone can find a known Wi-Fi by itself. The teacher decides |

It can't stop someone who has a second phone, or an AI that runs on the phone itself. Tell the judges before they ask.

## 9. What works, and what we still build

| Part | State today | Who |
|---|---|---|
| Write, approve, change and play a notice | Works | Person 1 |
| Check by listening, voice note, code or pasted text | Works | Person 1 |
| Attendance: who was in the room | Works, also with a real phone. Not tried with several real phones at once | Person 1 |
| Live link | Works: [kuhu-notices.onrender.com](https://kuhu-notices.onrender.com) | Person 1 |
| Read a notice in three languages | Works | Person 2 |
| Write a notice in three languages | Works | Person 3 |
| See what a notice said before | Works | Person 2 |
| "Notices you checked": says when one has changed | Works | Person 2 |
| Put a withdrawn notice back (the admin) | Works | Person 1 |
| Put the whole demo back to its samples (the admin) | Works | Person 1 |
| Withdraw a notice or send it back, and check every word before approving | Works | Person 3 |
| "Ask the office" about a message nobody can confirm | Works | Persons 1 and 2 |
| QR code on the play page and for attendance | Works | Person 1 |
| Quiz in airplane mode | Works, also with a real phone. Not tried with several real phones at once | Person 1 |
| Demo video | Done: [watch it](https://youtu.be/o-3tndx3nV0). How we made it: [the guide](VIDEO.md) | Everyone |

The times are in [the plan](PLAN.md).

## 10. How the code is laid out

```
web/      what people see: pages, buttons and colours
server/   what decides and remembers: sign-in, approvals and the database
shared/   what both sides need: codes, chirps, seals, the message check and the rules of attendance and quizzes
docs/     this guide, the plan and our task sheets
```

This is what happens when a phone hears a chirp:

1. `web/src/sound/listen.ts` takes sound from the microphone and finds the code in it.
2. `web/src/api.ts` asks our server for the notice with that code.
3. `server/src/app.ts` receives the question and hands it to `server/src/notices.ts`.
4. `notices.ts` reads the notice from the database. The tables are in `server/src/schema.sql`.
5. `web/src/pages/NoticePage.tsx` shows the answer.

Everything else in Kuhu works the same way: a page asks, the server decides, and the page shows the answer. For attendance, the teacher's page is `web/src/pages/RoundPage.tsx`, the student's page is `HerePage.tsx`, and `server/src/attendance.ts` decides who counts. For a quiz, they are `RunQuizPage.tsx`, `QuizPage.tsx` and `server/src/quiz.ts`, and `shared/src/quiz.ts` has the lock. Questions to an office are in `server/src/questions.ts`.

| We use | For |
|---|---|
| React | The pages. Each piece of the screen is a function that returns what to show |
| Tailwind CSS | How things look, written as class names such as `bg-ink` |
| Node.js and Express | Our own server. The rules ask for one, and discourage ready-made ones such as Firebase |
| Postgres | The database |
| TypeScript | The language of all our code. It is JavaScript with types |

### If you know Java, you can already read most of it

| Java | TypeScript |
|---|---|
| `int count = 5;` | `const count: number = 5` |
| `String name` | `name: string` |
| `int add(int a, int b) { ... }` | `function add(a: number, b: number): number { ... }` |
| `List<String>` | `string[]` |
| `x -> x * 2` | `(x) => x * 2` |

`if`, `for`, `while`, `return` and `try/catch` work almost the same way. Three things are new, so learn these first:

1. **React components:** a function that returns a piece of the screen. These are the `.tsx` files.
2. **`useState`:** how a page remembers something, such as the chosen language.
3. **`async` and `await`:** wait for something slow, such as an answer from the server, without freezing the page.

### Which files you have to know

Nobody has to know all of them. Each person learns about eight files well enough to explain them. Your list, with questions a judge may ask, is on your task sheet: [person 1](tasks/person-1.md), [person 2](tasks/person-2.md), [person 3](tasks/person-3.md), [person 4](tasks/person-4.md). When you build something new, its file joins your list.

Before the final, each of us explains our files to the others, because the judges may ask any of us.

## 11. How we work

1. **Set up your laptop** once, with [these steps](tasks/setup.md).
2. **Get your prompt from Person 1.** They come one at a time. Copy the whole prompt into ChatGPT or Claude. It already contains everything the AI needs to know.
3. **Paste the answer** into the file that the prompt names, and save.
4. **Check it** with the steps on your task sheet. If something is broken, give the AI the full error message.
5. **Understand it.** Every prompt ends with the AI asking you questions about the code. Answer them, and ask again until it is clear.
6. **Add one line** to your file in `docs/ai-usage/`: which AI you used, and for what.
7. **Push it** from your own GitHub account, on your own branch. The commands are in [the plan](PLAN.md). Person 1 checks it and merges it.

Free ChatGPT and free Claude both stop after a number of messages. Use one for code and the other for questions, so that you don't run out in the middle of a job.

Stuck for 20 minutes? Ask in the group, and send a screenshot.

## 12. Rules we must not break

- **Name every AI tool** in the README. Using AI is allowed. Hiding it can get us disqualified.
- **Be able to explain your own code.** A team that can't may be disqualified.
- **Use nothing from older projects,** not even our own.
- **Use no real student data,** and put no passwords or phone numbers in the repository.
- **Credit every library** in the README. Ask Person 1 before you add one.
- **Push small pieces from your own account,** when you make them. The judges read our history.
- **Submit a working live link and a video.** If one is missing, we are not judged at all.

Round 1 is scored on the technical side (30 points), the problem and workflow (20), messy cases (20) and how easy Kuhu is to use (15). The last 15 points are for the presentation and questions in the final. One workflow that works completely scores better than many half-built ones.

## 13. What we have tested

| Test | Result |
|---|---|
| Real phone, about 30 cm from a Mac, normal chirp | Heard 10 of 10 |
| Attendance and the quiz in airplane mode, with a Mac and one real phone | Both worked |
| WhatsApp video call, normal chirp, three tries of ten | Heard 0, 0 and 1 |
| Google Meet, normal chirp | Heard 0 of 10 |
| Noise as strong as the chirp, played three times, simulated on a computer | All phones heard it |
| Noise twice as strong, played three times, simulated | 80% heard it. At half the distance, all did, even with one play |
| High chirps while people talk, up to three times as loud as the chirp, simulated | Heard 100% |
| Normal chirps while people talk twice as loud as the chirp, simulated | Between 36% and 100% heard, depending on how we imitate the voices. Only a real class can tell |
| Attendance in a browser, 12 students, simulated sound | All 12 counted. Not counted: a second student on the same phone, a recording, and a phone that heard nothing |
| 600 phones in 10 classes at the same moment, on a laptop | All counted. The slowest answer took 21 milliseconds |
| 40 phones ask an office about the same message at the same moment | One question, with "40 people asked" |
| Quiz in Chrome, really offline, with a sound file in place of the microphone | The chirp opened it. After a reload with our server switched off, every answer was still there. It was handed in when the server came back |
| 600 phones hand in a quiz at the same moment, each of them twice | Every quiz counted once. The slowest answer took a tenth of a second |
| A chirp squeezed the way YouTube squeezes sound, simulated | Still heard, also at a quarter of the usual quality |
| 41 people press random buttons at the same moment, for 20 seconds | 37,000 requests without an error of ours. Afterwards, 15 rules still held, such as "nobody approved their own words" |
| 18,000 wrong requests: broken addresses, hidden characters, far too much text | Always a clear answer. Before we fixed it, 326 of them ended in an error |
| 3,000 notices and 3,000 questions in the database | Checking a message takes about 25 milliseconds |
| Every page at five sizes, with text twice as big, and without a mouse | Nothing is cut off, and every button can be reached |
| The same website in Safari's engine on a Mac, with simulated sound | A notice, attendance and a quiz worked from start to end |
| Another AI, which had never seen Kuhu, tried to break it for 17 minutes | It found nine problems. Six are fixed, and one is fixed for every phone and laptop that we know already. Two are limits, and we say them openly: a private window and a laptop (see part 14) |
| Automatic tests of our code | 125 of 125 pass |

**Not tested yet:** attendance and quizzes with several real phones at once, phone to phone, two metres apart, a real noisy room, a real WhatsApp voice note, the high chirp on a real phone, and iPhones. If a judge asks, say so. We only claim what we have tried.

## 14. What Kuhu can't do

- It helps only people who check. Someone who trusts a fake without opening Kuhu can still be fooled.
- It needs internet to look up a notice.
- In a very loud crowd, the phones have to be close together.
- Chirps don't get through video calls. For an online class, send the code or the sound file.
- Two people in one office who work together can post something false. Both names stay in the log.
- In attendance, a friend's phone in someone's pocket still counts, and so does a private window, because it looks like a second phone. That is why the teacher counts heads. A programmer in class could also pass the codes on within seconds.
- In a quiz, a second phone can still go online, and an AI that runs on the phone itself needs no internet. On a laptop, one window can be offline while another is not, so a quiz is for phones.
- Classes and their students are sample data. There is no page to add a class yet.

Tell the judges about these before they ask. The problem statement says that honest teams who plan around their limits will be rewarded.

## 15. Words we use

| Word | Meaning |
|---|---|
| Chirp | The short sound that carries a notice's code |
| Code | The 8 characters that belong to one notice, such as `K7QX-2MD5` |
| Seal | The round stamp, drawn from the tones of the chirp |
| Version | One set of words for a notice. A change makes a new version, and we keep the old ones |
| Live | Approved, so students can see it |
| Withdraw | Take a live notice back |
| Round | One time that a teacher takes attendance |
| Sheet | One student's quiz on one phone: the locked questions and the answers |
| Component | A function in React that returns one piece of the screen |
| Props | The values that a page hands to a component |
| API | The list of questions our website can ask our server |
| Branch | Your own copy of the code, where you can't break anything for the others |
| Pull request | Asking Person 1 to add your branch to the main code |
| Merge | Adding it |
