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
| `POST /api/session` | `login`, `password` | The person, and a cookie that lasts 12 hours |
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

`text` looks like this. English is needed. Hindi and Telugu can be left out.

```json
{ "en": { "title": "...", "body": "..." }, "hi": { "title": "...", "body": "..." } }
```
