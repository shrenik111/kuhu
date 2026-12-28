# The API

The website talks to our server through these addresses. The exact shapes are in [types.ts](../shared/src/types.ts). In the website, use the ready-made functions in [api.ts](../web/src/api.ts).

When something goes wrong, the answer is `{ "message": "...", "field": "en.title" }`. The message can be shown to people as it is. `field` is there only when one box in a form is wrong.

## Anyone

| Address | Gives |
|---|---|
| `GET /api/notices` | The latest live and withdrawn notices |
| `GET /api/notices/:code` | One notice, with older versions. 400 when the code is mistyped, 404 when no office posted it |
| `POST /api/notices/find` | Send `message`, up to 6,000 letters. Gives the `notice` it was copied from and its `lang`. If no office posted it, `notice` is `null` and `close` has up to three similar ones |
| `GET /api/health` | `{ "ok": true }` when the server and database work |

## Signing in

| Address | Send | Gives |
|---|---|---|
| `POST /api/session` | `login`, `password` | The person, and a cookie that lasts 12 hours, or a semester for students |
| `GET /api/session` | | The person, or `null` |
| `DELETE /api/session` | | Signs out |

## Offices

Each office sees only its own notices. The admin sees all of them.

| Address | Who | Send |
|---|---|---|
| `GET /api/office/notices` | writer, approver, admin | |
| `POST /api/office/notices` | writer, approver | `requestId` (made once per form), `text` |
| `POST /api/office/notices/:code/change` | writer, approver | `text` |
| `POST /api/office/notices/:code/approve` | approver, admin | `number` of the version they read |
| `POST /api/office/notices/:code/send-back` | approver, admin | `number`, `note` |
| `POST /api/office/notices/:code/withdraw` | approver, admin | `reason` |
| `POST /api/office/notices/:code/restore` | admin | |
| `GET /api/office/notices/:code/log` | writer, approver, admin | |

In the list of notices, `latest` has the newest words and `live` has the words that students see now. So an approver can see what is about to change.

`text` looks like this. English is needed. Hindi and Telugu can be left out.

```json
{ "en": { "title": "...", "body": "..." }, "hi": { "title": "...", "body": "..." } }
```

## Attendance: the teacher

Teachers see only their own classes. The admin sees all of them. Everything below `/api/rounds` answers with the whole round again, except `chirp`.

| Address | Send | Gives |
|---|---|---|
| `GET /api/classes` | | The classes, each with its latest five rounds |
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
