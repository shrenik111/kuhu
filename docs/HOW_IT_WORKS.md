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

`5.30 PM`, `5:30 pm` and `५:३०` count as the same time. We look at a pasted message once and never save it.

## Hard cases

| What can go wrong | What Kuhu does |
|---|---|
| A stolen office account posts a fake notice | It stays hidden: a second person has to approve. The database refuses it too |
| Two approvers press different buttons at the same moment | One decision counts. The other person is told what happened |
| Send is pressed twice on slow internet | The form has its own id, so only one notice is made |
| A clerk changes the words while the head is reading | The approval names the version that was read, so it is refused |
| An old voice note keeps going around after a change | Its chirp leads to the newest words |
| Someone changes one word, such as a date or "not" | The message check marks it. A test changes, drops and adds a word at every place in every sample notice |
| Someone adds a payment line to a real notice | We show the added line and say that the office did not write it |
| Someone puts a real code on a fake message | We say that the code belongs to another notice, and show that notice |
| The chirp is not ours, or the notice is not in Kuhu | We say "we can't confirm this". We never call it fake |
| The database starts late, or restarts | Our server keeps running and connects again by itself. Until then, people are asked to try again |
| No internet when the chirp is heard | The code is remembered and looked up when the phone is back online |
| The voice note is on the same phone | A phone can't listen to itself, so the file can be opened directly |
| No microphone, or it was refused | Type the 8-character code |
| Someone guesses passwords | Ten wrong tries, then a 15-minute wait for that login |

## The database

- **offices**, **people**, **sessions**: who can do what.
- **notices**: one row per notice, with its code, its office, which version is live and whether it was withdrawn.
- **versions**: every set of words, who wrote it and who decided. The table itself refuses a version approved by its writer, and allows only one waiting version per notice.
- **log**: every step, with the person and the time.

We never check first and change later. Each change is one database step that only works if the notice is still in the state we expect. That is why two people cannot both win.

## What would break first with 10 times the students

Looking up a code is one small read, so the server copes. The first thing to slow down would be the message check, because it compares with the newest 500 notices every time. We would let Postgres pick the likely ones first. The count of wrong passwords would also have to move into the database: it lives in one server's memory, so with two servers each would count alone.
