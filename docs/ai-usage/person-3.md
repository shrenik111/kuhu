# AI use: person 3

The rules say that AI help has to be disclosed. Add one line with every push.

| Date and time | Tool | What it helped with | Files | What I changed or checked myself |
|---|---|---|---|---|
| 28 Dec, 10:09 pm | ChatGPT | Drafted the multilingual notice form and applied the explicit React ChangeEvent type | web/src/pages/office/NoticeForm.tsx | Tested the half-filled Hindi error, empty Hindi skip and submission, and English-only translation warning; npm.cmd run check passed |
| 28 Dec, 11:37 pm | ChatGPT | Built the reason form for sending back or withdrawing notices, and the three-language review with changed words marked | web/src/pages/office/AskReason.tsx; web/src/pages/office/WordsToCheck.tsx | Ran npm.cmd run check; as Suresh N confirmed the English diff, Hindi/Telugu not-changed labels, Send back form, and blank-reason error; canceled before sending |
| 29 Dec, 12:04 am | ChatGPT | Applied Person 1's correction for missing-language warnings and the requested send-back form adjustments | web/src/pages/office/AskReason.tsx; web/src/pages/office/WordsToCheck.tsx | Ran npm.cmd run check successfully; checked the Telugu-removal warning logic in the code. The local browser test could not be completed because the browser could not connect to the running localhost server |


