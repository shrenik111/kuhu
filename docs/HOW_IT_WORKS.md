# How Kuhu works

## The problem

A college posts a notice on paper or in a WhatsApp group. Students forward it as text, a photo or a voice note. From then on:

- anyone can change the words before forwarding,
- a corrected notice never reaches the people who got the first one,
- nobody can check a copy without calling the office.

This really happens. In April 2022, Osmania University had to [warn students about a fake exam circular](https://telanganatoday.com/hyderabad-osmania-university-issues-alert-on-fake-exam-circular) that was spreading on social media.

**Who uses Kuhu:** office staff who write notices, their heads who approve them, and students who want to know whether a message is true.

## The life of a notice

| Step | Who | What Kuhu does |
|---|---|---|
| Write | A clerk | Saves it as version 1, "waiting". Students cannot see it |
| Approve | Someone else in the same office | Makes it live. Nobody can approve their own words |
| Play | The office | Plays a koel call, then the notice's code as sound. It plays three times, because one play is easy to miss |
| Check | Any student | Hears or types the code, and gets the original from our server. Or pastes the text, and sees what was changed |
| Change | A clerk, then an approver | Adds a new version. The old one stays live until the new one is approved, and is kept afterwards |
| Withdraw | An approver | Takes it back at once, with a reason that students can read |

## The chirp

A chirp carries only a code: 6 random characters and 2 check characters, such as `K7QX-2MD5`. It never carries the notice itself. So a real chirp stuck onto a fake message still leads to the real notice.

- **Check characters.** Noise can change a letter. Two sums over the letters catch any one or two wrong letters, so we never show the wrong notice.
- **The seal.** A chirp plays six tones together, five times: 30 tones. The seal has 30 lines, one for each tone. Higher tones swing wider.

## The message check

Some students only have a forwarded text. They paste it, and Kuhu does two things.

1. **Finds the notice.** Rare words, such as a hall number, count for more than common ones, such as "exam". Old versions count too.
2. **Lines up the words.** We use the Smith-Waterman method, which biologists use to compare DNA. It finds the part that was copied and ignores greetings around it. Then every changed, missing or added word is marked.

`5.30 PM`, `5:30 pm` and `५:३०` count as the same time. We look at a pasted message once and forget it. We keep it only when the student sends it to an office.

## When no office has posted it

Kuhu says "We can't confirm this", and the student can ask an office with one tap.

- **Many people, one question.** The words without greetings make a fingerprint, and the database allows each fingerprint only once. So forty phones that ask at the same moment land on one question. Somebody who has only a part of the message finds it too.
- **One person can say no. Nobody can say yes.** "We did not send this" needs only one person, because it has to be quick, and a wrong "no" can be taken back. There is no button for "yes". For that the office posts a notice, and a notice needs two people. So a stolen account can't make a fake look real.
- **The answer finds the student.** The page looks for it every five seconds and turns red by itself. Later it is on the front page of the phones that asked. A button sends the answer back to the group where the rumour came from.
- **No question gets lost.** An office can pass one on, but it keeps its age. After a day it turns red for the office, and students are told to ask in person.
- **We don't know who asked.** Each phone gets a random number in a cookie, and we keep only a scrambled copy.

## When a notice changes later

Kuhu can't call a student back, because it doesn't know who they are. So the phone itself remembers which notices it has checked, and which version. The next time somebody opens the front page, it asks how these notices are now. If one has changed or was withdrawn, a strip at the top says so.

## Attendance

A teacher's laptop plays a new chirp every 3 seconds. Phones that hear it report its code. Three different chirps out of six in a row count as "here".

- **The code** starts with U, a letter that notice codes never use. So a notice can't be taken for attendance, or the other way round.
- **It lives for 6 seconds,** by our database's clock. A phone in the room reports a chirp about 2 seconds after it starts. That leaves time for slow internet, but not for recording a chirp and sending it on.
- **Three of six in a row.** In our test, 1 of 30 chirps got through a video call. At that rate, a friend on a call has a 1% chance in two minutes. If any three chirps counted, it would be 15%.
- **One phone, one student.** Each phone gets a random number in a cookie. The database allows it for one student in a round. We keep only a scrambled copy.
- **We never save "here" for a phone.** We save which chirps it heard, and work out the rest. So two reports at the same moment can't disturb each other, and we could change the rule later without losing anything.
- **High chirps first.** They are above 15,000 Hz, where talking does not reach. If phones listen and miss four of them in a row, the page goes over to normal chirps by itself.

## A quiz in airplane mode

Anyone can answer a Google Forms quiz with ChatGPT. So Kuhu shows the questions only while a phone is offline. A phone without internet can still hear, and that is how the teacher opens the quiz for everybody at the same moment.

| Step | What happens |
|---|---|
| Get ready | The phone gets the questions, but locked. It also saves our website, so that the page opens without internet |
| Go offline | A phone calls our server every 2 seconds. When the calls stop, the teacher sees it as offline |
| Start | The laptop plays a chirp with the code of the quiz. The code is the key, so the questions open |
| Answer | Every phone shows its own order of questions and answers, and saves each tap |
| Hand in | The student goes online again, and the answers are sent by themselves |

- **Nobody can read the questions early.** They are locked with AES-GCM, and the key is made from the code. Our server gives the code out only after the start, also to the teacher. There are a billion codes, and every guess takes a million rounds of scrambling.
- **The right answers are not in there.** A phone gets them after the quiz, and only if it handed in.
- **Going online gives itself away.** The page keeps calling our server while the questions are open. When a call gets through, the questions disappear and the student's slot on the teacher's page turns red. The phone also counts the seconds it was online or away from the page, and sends them with the answers.
- **We say what happened, not that somebody cheated.** A phone can find a known Wi-Fi by itself. The teacher decides.

## Hard cases

**Notices**

| What can go wrong | What Kuhu does |
|---|---|
| A stolen office account posts a fake notice | It stays hidden: a second person has to approve. The database refuses it too |
| Two approvers press different buttons at the same moment | One decision counts. The other person is told what happened |
| Send is pressed twice on slow internet | The form has its own id, so only one notice is made |
| A clerk changes the words while the head is reading | The approval names the version that was read, so it is refused |
| An old voice note keeps going around after a change | Its chirp leads to the newest words |
| Someone changes one word, such as a date or "not" | The message check marks it. A test changes, drops and adds a word at every place in every sample notice |
| Someone hides a mark that turns letters around, so that 12 looks like 21 | We show the hidden mark and say that the message was changed |
| Someone writes 🅽🅾🆃 or ~not~, puts ❌ in front, or adds a comma: "No, hot water in Block C" | The message check reads these like a person does, and marks them |
| Someone adds a sentence from harmless words, such as "The exam is in the evening" | Only whole greetings are harmless. A sentence is shown as "not in the notice" |
| Someone adds a link that looks like ours | Only links to our own address are left out |
| An honest copy has emojis, bold marks, a greeting, two languages, "Jan" for "January" or the name line from a saved chat | None of that counts as a change |
| Someone adds a payment line to a real notice | We show the added line and say that it is not in the notice |
| Two real notices arrive in one message | We show the first one, and one tap checks the rest |
| Someone puts a real code on a fake message | We say that the code belongs to another notice, and show that notice |
| Someone checked a notice, and it changes a day later | The front page on their phone says so |
| The chirp is not ours, or the notice is not in Kuhu | We say "we can't confirm this". We never call it fake |
| The database starts late, or restarts | Our server keeps running and connects again by itself. Until then, people are asked to try again |
| No internet when the chirp is heard | The code is remembered and looked up when the phone is back online |
| The voice note is on the same phone | A phone can't listen to itself, so the file can be opened directly |
| No microphone, or it was refused | Type the 8-character code |
| Someone guesses passwords | Ten wrong tries, then a 15-minute wait for that login |
| A student types ten wrong passwords to lock the teacher out | A device that signed in before has its own ten tries, so the teacher still gets in |

**Questions to an office**

| What can go wrong | What Kuhu does |
|---|---|
| Forty students ask about the same rumour at the same moment | It becomes one question with "40 people asked". A test does exactly this |
| Every copy has another greeting, or is only a part | It leads to the same question. With one different word, it is another question |
| The first person wrote their name and room number around the message | Only the office sees that. Everybody else sees their own words |
| Someone writes more around a message that the office has denied | It stays denied |
| Two people in the office answer at the same moment | One answer counts. The other person is told who was faster |
| Someone presses the wrong button | They can take the answer back |
| A stolen office account wants to make a fake look real | It can't say "yes". Only a notice can, and that needs a second person |
| The office posts a notice about it later | The notice wins over "We did not send this" |
| The student picked the wrong office | That office passes the question on. It keeps its age, so nobody gains time |
| Nobody answers | After a day it turns red for the office and the admin, and students are told to ask in person |
| Someone sends jokes | The office closes them. After two, that phone can't ask for a week |
| Someone sends hundreds of messages | Five a day from one phone. One network can make 30 new questions an hour, and 200 people can join them. A phone that we know from class or from another day is never stopped by that |

**Attendance**

| What can go wrong | What Kuhu does |
|---|---|
| Someone records a chirp for a friend at home | The code is dead before the recording arrives. The page opens no files, and there is no code to type |
| A chirp slips through a video call | One is not enough. It takes three, close together |
| One phone is used for two students | The second one is refused and sent to the teacher. We don't say whose phone it was. A private window looks like another phone, so there only the head count helps |
| A friend signs in as someone else, on another phone | The teacher sees "not with their usual phone" |
| Someone carries a friend's phone to class | We can't see that. The teacher counts heads, and Kuhu says how many marks are too many |
| A phone has no power, no microphone or no internet | The teacher marks the student by hand. The change is kept with a name and a time |
| The internet drops for a moment | The phone sends the chirp again for as long as it counts |
| Phones or speakers can't manage high chirps | The page goes over to normal ones |
| The page is open in two windows | They never play over each other. One of them stops and says why |
| "Take attendance" is pressed twice | Both presses lead to the same round |
| The teacher's page is reloaded | The round goes on, and one press plays the chirps again |
| Students come late | "Play more chirps" works for three hours |
| A student of another class listens | The phone says that they are not on this list |
| The teacher made a mistake | Students see their own attendance, and the teacher or the admin can change it |

**A quiz in airplane mode**

| What can go wrong | What Kuhu does |
|---|---|
| A student goes online to ask ChatGPT | The questions disappear, and the teacher sees it within seconds |
| A phone says that it is offline, but it is not | We don't believe it. If a call reaches our server, the questions stay closed |
| A student opens another app | The page notices that somebody left it. The teacher reads for how long |
| Someone looks into the page with developer tools | The questions are scrambled until the chirp, and the right answers are not there at all |
| Someone passes the code on to a friend at home | The friend can answer, but the teacher sees "attendance did not count them" |
| One phone for two students, or two phones for one | The second one is refused. The database allows one sheet for each phone and each student |
| The quiz is open in two tabs | Both work on the same sheet, with the same time. What one tab saw or did also counts for the other |
| The page is reloaded, or the battery is empty | The phone has saved the page and every answer. Both come back without internet |
| A phone doesn't hear the chirp | The teacher plays it again, or gives out the code to type. Kuhu notes who typed it |
| A phone breaks in the middle of the quiz | "Start again" lets the student go on with another phone. The first answers no longer count, but we keep them |
| The internet is slow when everybody hands in | The phone tries again until it works. Three minutes are free, and after that the teacher sees how late it was |
| The same answers arrive twice | Only the first ones count |
| The teacher forgets to close the quiz | It closes by itself an hour after its end |
| The teacher's page is on the projector | It shows no question before the end, and scores with names only after a tap |

## The database

- **offices**, **people**, **sessions**: who can do what.
- **notices**: one row per notice, with its code, its office, which version is live and whether it was withdrawn.
- **versions**: every set of words, who wrote it and who decided. The table itself refuses a version approved by its writer, and allows only one waiting version per notice.
- **log**: every step, with the person and the time.
- **questions**, **question_phones**: a message that no office posted, which office has to answer, what it said, and which phones asked.
- **classes**, **class_students**: who teaches what, and who is on the list.
- **rounds**, **round_chirps**, **round_heard**: each time attendance was taken, every chirp, and who heard it.
- **round_phones**, **round_listeners**, **round_fixes**: which phone counts for whom, who was listening, and what the teacher changed by hand.
- **quizzes**, **quiz_sheets**: each quiz with its locked questions, and one sheet for every student who got it.

We never check first and change later. Each change is one database step that only works if the notice is still in the state we expect. That is why two people cannot both win.

## What would break first with 10 times the students

Looking up a code is one small read, so the server copes. Attendance copes too: with 600 phones in 10 classes at the same moment, every phone was counted, and the slowest answer took 21 milliseconds on a laptop. When 600 phones handed in a quiz at the same moment, each of them twice, every quiz was counted once, and the slowest answer took a tenth of a second. The first thing to slow down would be the message check, because it compares with the newest 500 notices and the newest 500 questions every time. With that many, one check takes about 25 milliseconds on a laptop, so one server manages about 40 a second. We would let Postgres pick the likely ones first. The count of wrong passwords would also have to move into the database: it lives in one server's memory, so with two servers each would count alone.
