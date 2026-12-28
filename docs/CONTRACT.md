# The API

The website talks to our server through these addresses. The exact shapes are in [types.ts](../shared/src/types.ts). In the website, use the ready-made functions in [api.ts](../web/src/api.ts).

When something goes wrong, the answer is `{ "message": "...", "field": "en.title" }`. The message can be shown to people as it is. `field` is there only when one box in a form is wrong.

## Anyone

| Address | Gives |
|---|---|
| `GET /api/notices` | The latest live and withdrawn notices |
| `GET /api/notices?codes=K7QX2MD5,H8TK4WA2` | How these notices are now, up to 20 of them. Codes that no office has posted are left out |
| `GET /api/notices/:code` | One notice, with older versions. 400 when the code is mistyped, 404 when no office posted it |
| `POST /api/notices/find` | Send `message`, up to 6,000 letters. Gives the `notice` it was copied from and its `lang`. If no office posted it, `notice` is `null`, `close` has up to three similar ones, and `asked` says what became of the question about it. 429 when one network sends more than 1,000 a minute |
| `GET /api/health` | `{ "ok": true }` when the server and database work |

## Asking an office about a message

This needs no login. Each phone gets a random number in a cookie, so that it counts once and finds its answers again.

| Address | Send | Gives |
|---|---|---|
| `GET /api/offices` | | The `id` and `name` of every office |
| `GET /api/questions` | | What this phone asked about in the last two weeks, with the answers |
| `POST /api/questions` | `message`, `office` | The question, with its `state` and how many `people` asked. 409 when an office has just posted it, 429 when this phone or its network asks too much. If somebody already asked, `office` can be left out |

A question is `waiting`, `denied` ("We did not send this"), `posted` (there is a notice about it now) or `dismissed` (closed without an answer).

## Signing in

| Address | Send | Gives |
|---|---|---|
| `POST /api/session` | `login`, `password` | The person, and a cookie that lasts 12 hours, or a semester for students. A second cookie marks the device, so that wrong passwords from somebody else can't lock it out. 429 after ten wrong tries |
| `GET /api/session` | | The person, or `null` |
| `DELETE /api/session` | | Signs out |

## Offices

Each office sees only its own notices. The admin sees all of them.

| Address | Who | Send |
|---|---|---|
| `GET /api/office/notices` | writer, approver, admin | Nothing. Gives the newest 300, and what waits for approval comes first |
| `POST /api/office/notices` | writer, approver | `requestId` (made once per form), `text`, and `question` if it answers one |
| `POST /api/office/notices/:code/change` | writer, approver | `text` |
| `POST /api/office/notices/:code/approve` | approver, admin | `number` of the version they read |
| `POST /api/office/notices/:code/send-back` | approver, admin | `number`, `note` |
| `POST /api/office/notices/:code/withdraw` | approver, admin | `reason` |
| `POST /api/office/notices/:code/restore` | admin | |
| `GET /api/office/notices/:code/log` | writer, approver, admin | |
| `GET /api/office/questions` | writer, approver, admin | |
| `POST /api/office/questions/:id/deny` | writer, approver, admin | |
| `POST /api/office/questions/:id/dismiss` | writer, approver, admin | |
| `POST /api/office/questions/:id/pass` | writer, approver, admin | `office`, the `id` of the one that should answer |
| `POST /api/office/questions/:id/reopen` | writer, approver, admin | |

`deny` means "we did not send this", `dismiss` closes a joke, and `reopen` takes either of them back.

One more address exists only because this is a demo. `POST /api/demo/fresh` is for the admin: it deletes everything except the people and puts the samples back.

In the list of notices, `latest` has the newest words and `live` has the words that students see now. So an approver can see what is about to change.

`text` looks like this. English is needed. Hindi and Telugu can be left out.

```json
{ "en": { "title": "...", "body": "..." }, "hi": { "title": "...", "body": "..." } }
```

## Attendance: the teacher

Teachers see only their own classes. The admin sees all of them. Everything below `/api/rounds` answers with the whole round again, except `chirp`.

| Address | Send | Gives |
|---|---|---|
| `GET /api/classes` | | The classes, each with its latest rounds and quizzes |
| `POST /api/classes/:id/rounds` | | The `id` of a new round, or of the one that is running |
| `GET /api/rounds/:id` | | The round, with every student |
| `POST /api/rounds/:id/chirp` | | The `code` and `number` of the next chirp. 409 when another window is playing, 410 when the round is closed |
| `POST /api/rounds/:id/stop` | | |
| `POST /api/rounds/:id/more` | | Opens the round for two more minutes, up to three hours after it started |
| `POST /api/rounds/:id/heads` | `heads` | |
| `POST /api/rounds/:id/students/:student` | `present` | |

## Attendance: the student

| Address | Send | Gives |
|---|---|---|
| `GET /api/here` | | The student's own latest rounds |
| `POST /api/here/listening` | | The same. Also tells the teacher that this phone is listening |
| `POST /api/here` | `code` | How many of the three chirps this phone has `heard`, and if the student is `present`. 410 when the chirp is too old, 409 when the phone belongs to someone else |

## A quiz in airplane mode: the teacher

Teachers see only the quizzes of their own classes. The admin sees all of them. Opening, closing and "again" answer with the whole quiz.

| Address | Send | Gives |
|---|---|---|
| `POST /api/classes/:id/quizzes` | `requestId` (made once per form), `title`, `minutes`, `questions` | The `id` of the new quiz. 400 when something is missing. The `field` is `question 0` for the first question |
| `GET /api/quizzes/:id` | | The quiz with every student. `code` is `null` until it is open |
| `POST /api/quizzes/:id/open` | | Starts the time, and gives out the `code` that the chirp plays |
| `POST /api/quizzes/:id/close` | | From now on, students see the results |
| `POST /api/quizzes/:id/students/:student/again` | | Gives one student a new start, also on another phone |
| `DELETE /api/quizzes/:id` | | Only before the start. 409 after it |

## A quiz in airplane mode: the student

| Address | Send | Gives |
|---|---|---|
| `GET /api/quiz` | | The student's own quizzes, with a `score` once they are closed |
| `POST /api/quiz/:id/ready` | | A `ticket`, and the questions, `locked`. 409 when the phone or the student already has one |
| `GET /api/quiz/:id/result` | | The right answers, only after the end and only for students who handed in |

These two need no sign-in, because the ticket says whose quiz it is.

| Address | Send | Gives |
|---|---|---|
| `POST /api/quiz/call` | `ticket`, `writing` | The `state` of the quiz. A phone sends this every 2 seconds when it has internet. `writing` means that its questions are open, and that is what the teacher sees in red |
| `POST /api/quiz/hand-in` | `ticket`, `answers`, `typed`, `online`, `away` | Nothing. Only the first answers count, so a phone can send them again |
