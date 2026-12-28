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

**Can someone in class record the attendance chirp for a friend at home?**
Yes. Anything a phone can hear, it can also record. But attendance only works through the live microphone: files can't be opened there, and there is no code to type. Playing the recording out loud doesn't help either, because every chirp has a new code that works for 6 seconds, so the recording arrives too late. Voice notes also lose the high sound. Live calls block nearly all of it too: in our test, 1 of 30 normal chirps got through a WhatsApp video call, and none through Google Meet. So one chirp is not enough: a phone has to hear three different ones, close together. With the numbers from our test, a friend on a call has a 1% chance.

**Can one student mark a friend who is absent?**
With two phones, yes: we can't see whose hand holds a phone. A private window on one phone also looks like a second phone, because we know phones only by a random number in the browser. That is why the teacher counts the heads. Kuhu then says how many marks are too many, and lists the students who came with a different phone than before.

**What if a student's phone is dead, or can't hear the chirps?**
The teacher marks them by hand, and Kuhu keeps who did it and when. Kuhu tries high chirps first and goes over to normal ones when phones hear nothing.

**Why a quiz in airplane mode?**
Anyone can answer a Google Forms quiz with ChatGPT. In Kuhu the questions are open only while the phone is offline. Sound makes that possible: the chirp still reaches a phone without internet, so the teacher opens the quiz for the whole class at the same moment.

**Can students still cheat in the quiz?**
Yes, in some ways. A second phone in a pocket is online, and we can't see it. An AI that runs on the phone itself needs no internet. Opening it means leaving our page, and the teacher sees that, but not when two apps share the screen. On a laptop, the browser's own tools can take one window offline while another stays online, so a quiz is for phones. Someone who can program could change the page on their own phone. So the teacher still walks around, as in every test. What we take away is the easy way: open another tab and ask.

**Can someone read the questions before the quiz starts?**
No. The phone gets them locked. The key is made from a code that our server gives out only when the teacher presses Start. The right answers are not on the phone at all.

**What if a phone goes online by accident?**
The questions disappear until it is offline again. The teacher sees for how many seconds it was online. We never write "cheated", because a phone can find a known Wi-Fi by itself.

**What if the place is noisy, or the chirp is too quiet?**
Noise can hide a chirp, but it can't turn it into another notice. Two of the eight letters are a check, and a damaged code is thrown away. Kuhu also plays every chirp three times. In our simulation, all phones caught it when the noise was as strong as the chirp, and 80% did when the noise was twice as strong. With the phone at half the distance, all of them caught it, even with one play. After 15 seconds without a chirp, the phone says what to try, and the code can always be typed.

**What if a student is at home and only has the text?**
They paste it. Kuhu finds the notice it was copied from and marks every word that was changed. This is the backup for when there is no sound to play. The voice note and the printed code work at home too.

**What if no office has posted the message?**
We say "We can't confirm this", and the student asks an office with one tap. Everybody with the same message lands on the same question, so the office answers once. If it did not send the message, the page turns red for everyone who checks it.

**Why can one person say no, when a notice needs two?**
A wrong "no" is annoying, but it can be taken back. A wrong "yes" makes a fake look real. So there is no button for "yes". The office writes a notice instead, and a second person approves it.

**Can't students flood the offices with jokes?**
A phone can ask about five messages a day, and after two jokes it has to wait for a week. Someone who clears their cookies gets around that. So one network can make only 30 new questions an hour, and it can't pretend to be more than 200 people. Phones that we know from class or from another day are not held up by that. We chose this over a login. A student who is worried about a fine should be able to ask without giving a name.

**How does a student find out that a notice has changed?**
Their phone remembers which notices it has checked, and the front page says when one is different now. An old voice note also leads to the newest words. We send no push messages yet. A website can, once the student allows it, so that would be our next step.

**Why sound, and not a QR code?**
A voice note or an announcement has nothing to scan, and one chirp reaches a whole room at once. A QR code can also open any website. In 2026, Delhi University [found forged certificates with fake QR codes](https://www.dinamalar.com/news/kalvimalar-news-en/du-plans-ai-based-tool-to-detect-forged-documents-in-admissions/60709). Kuhu never opens an address from a chirp. It only looks up a code on our own server.

**Why not just the college website?**
In 2022, Osmania University [warned students about a fake exam circular](https://telanganatoday.com/hyderabad-osmania-university-issues-alert-on-fake-exam-circular) and told them to follow only its website. That leaves the work to the student: find the right page and the right file, then compare. Kuhu starts from the message they already have.

**Why would anyone switch from WhatsApp?**
Students don't have to. Notices can still travel there. Only the office changes where it writes them. Students install nothing, and need an account only for attendance.

**What if only some offices use it?**
One office is enough to start. For everything else we say "We can't confirm this", never "fake".

**What can Kuhu not do?**
- It protects only people who check. Someone who hears a chirp in a fake voice note and trusts it without opening Kuhu can still be fooled.
- It needs internet to look up a notice.
- In a very loud crowd, the phones have to be close together.
- Chirps do not get through video calls. In an online class, share the code or the sound file instead.
- Two people in one office who work together can post something false. Both names stay in the log.
- In attendance, a phone without its owner still counts until the teacher notices, and one phone with a private window can count for two. A programmer in class could also pass codes on within seconds.
- In a quiz, it can't see a second phone, an AI that runs on the phone itself, or a laptop where only one window is offline.

**What breaks first with 10 times the students?**
Looking up a code is one small read. For attendance, we tried 600 phones in 10 classes at the same moment, and the slowest answer took 21 milliseconds on a laptop. When 600 phones handed in a quiz at the same moment, it was a tenth of a second. Comparing pasted text is the heavy part, because it reads the newest 500 notices and 500 questions every time. That takes about 25 milliseconds, so one server manages about 40 checks a second. Next we would let Postgres pick the likely ones first. The count of wrong passwords is also kept in one server's memory, so it would have to move into the database.

**Can the admin really delete everything?**
Only in this demo. Everybody can sign in to it, so it needs a way back to the samples. A real college would not get this button, because the log of who did what has to stay.

**Did AI write this?**
AI tools helped a lot, and the README says which ones and for what. Each of us can explain the files on our own task sheet.
