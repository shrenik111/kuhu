# Questions the judges may ask

Everyone should be able to answer these without reading them out.

**What is the main idea?**
Is this notice real, and is it still the latest version? Kuhu answers that in a few seconds.

**Why can't a professor just say it in class?**
That reaches only the students in that room, at that moment. Hostel and bus notices never go through a class. A fake can arrive at night or in the holidays, and dates change after they are announced. The professor may have seen the same WhatsApp forward as everyone else. Class is still a good place to play the chirp, because then every phone in the room gets the original.

**How do students get the chirp?**
The office plays it on a speaker in class, in the hostel or on the bus. Or it sends the chirp as a voice note, which students can forward or open as a file in Kuhu.

**What stops someone from copying or changing a chirp?**
Nothing stops copying, and copying does no harm. A chirp carries only a code. The words come from our server. Put a real chirp on a fake message, and the phone still shows what the office wrote. A made-up chirp gets "We can't confirm this", because a notice only exists after two people in the office agreed to it.

**Can someone in class record the attendance chirp for a friend at home?** (once attendance is built)
Yes. Anything a phone can hear, it can also record. But attendance only works through the live microphone: files can't be opened there, and there is no code to type. Playing the recording out loud doesn't help either, because the code changes every few seconds and our server refuses old ones, so the recording arrives too late. Voice notes also lose the high sound. Live calls block nearly all of it too: in our test, 1 of 30 normal chirps got through a WhatsApp video call, and none through Google Meet. So one chirp is not enough, and a phone has to hear three different ones. We can't stop someone from carrying a friend's phone to class, so the teacher should still compare our count with the heads in the room.

**What if the place is noisy, or the chirp is too quiet?**
Noise can hide a chirp, but it can't turn it into another notice. Two of the eight letters are a check, and a damaged code is thrown away. Kuhu also plays every chirp three times. In our simulation, all phones caught it when the noise was as strong as the chirp, and 80% did when the noise was twice as strong. With the phone at half the distance, all of them caught it, even with one play. After 15 seconds without a chirp, the phone says what to try, and the code can always be typed.

**What if a student is at home and only has the text?**
They paste it. Kuhu finds the notice it was copied from and marks every word that was changed. This is the backup for when there is no sound to play. The voice note and the printed code work at home too.

**Why sound, and not a QR code?**
A voice note or an announcement has nothing to scan, and one chirp reaches a whole room at once. A QR code can also open any website. In 2026, Delhi University [found forged certificates with fake QR codes](https://www.dinamalar.com/news/kalvimalar-news-en/du-plans-ai-based-tool-to-detect-forged-documents-in-admissions/60709). Kuhu never opens an address from a chirp. It only looks up a code on our own server.

**Why not just the college website?**
In 2022, Osmania University [warned students about a fake exam circular](https://telanganatoday.com/hyderabad-osmania-university-issues-alert-on-fake-exam-circular) and told them to follow only its website. That leaves the work to the student: find the right page and the right file, then compare. Kuhu starts from the message they already have.

**Why would anyone switch from WhatsApp?**
Students don't have to. Notices can still travel there. Only the office changes where it writes them. Students need no account and install nothing.

**What if only some offices use it?**
One office is enough to start. For everything else we say "We can't confirm this", never "fake".

**What can Kuhu not do?**
- It protects only people who check. Someone who hears a chirp in a fake voice note and trusts it without opening Kuhu can still be fooled.
- It needs internet to look up a notice.
- In a very loud crowd, the phones have to be close together.
- Chirps do not get through video calls. In an online class, share the code or the sound file instead.
- Two people in one office who work together can post something false. Both names stay in the log.

**What breaks first with 10 times the students?**
Looking up a code is one small read. Comparing pasted text is the heavy part, because it reads the newest 500 notices every time. Next we would let Postgres pick the likely ones first. The count of wrong passwords is also kept in one server's memory, so it would have to move into the database.

**Did AI write this?**
AI tools helped a lot, and the README says which ones and for what. Each of us can explain the files on our own task sheet.
