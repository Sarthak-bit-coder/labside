# Video shot list

The video is optional. Keep it under 2 minutes. This plan takes about 1 minute 50 seconds.

## Before you record

Open these browser tabs in this order. Set the page zoom to 125% so text is easy to read in the video.

1. **Home:** https://labside.vercel.app, scrolled to "On the handout."
2. **Review:** Start a lab > Open sample Vitamin C test > Next: review the guide. Scroll to "Steps."
3. **Caught mistake:** follow "Set up the caught mistake" below.
4. **Bench mode:** open the Vitamin C test again and go through to Bench mode. Stop on step 3.
5. **Color Watch:** https://labside.vercel.app/watch-test
6. **About:** https://labside.vercel.app/about

Close other windows, turn on Do not disturb, and hide bookmarks. Your name, email and messages should not be on screen.

### Set up the caught mistake

1. Open https://labside.vercel.app/lab and paste in all the text from `samples/vitamin-c.txt`.
2. Choose **With any chatbot**, then **Make my bench guide**.
3. Paste all the text from `submission/video-demo-reply.json` into **Paste the reply here**, then choose **Check this reply**.
4. Choose **Next: review the guide** and scroll to step 2. It says "Check this step."

That file is a reply written by Claude, with 20 mL changed to 200 mL on purpose. Say so in the video. Do not present it as a mistake the AI made by itself.

## Shots

| Time | Tab | Do | Say |
|---|---|---|---|
| 0:00 | 1 Home | Point at the underlined sentence | "This lab says to stop when the blue-black color disappears. What if you can't see that?" |
| 0:12 | 1 Home | Move to the "In LabSide" side | "LabSide turns the handout into one step at a time, and turns color into sound." |
| 0:22 | 2 Review | Scroll slowly down the steps | "This one is a saved example. With your own handout, AI splits it up, and plain code checks every step against the teacher's words." |
| 0:42 | 3 Caught mistake | Point at "Check this step" | "In this AI reply, 20 was changed to 200 on purpose, as a test. LabSide caught it and shows the teacher's sentence." |
| 0:55 | 4 Bench mode | Press Tab until Next is outlined, then Enter | "I'm using only the keyboard. The safety warning stays with its step." |
| 1:07 | 5 Color Watch | Choose Turn on Color Watch, then Set starting color | "This is a built-in animation, not a real camera. Listen." |
| 1:15 | 5 Color Watch | Wait about 15 seconds | Stay quiet while the tone rises to "change detected." |
| 1:35 | 6 About | Scroll to "Your privacy" | "It's free, it has no accounts, and the camera picture never leaves the device." |
| 1:45 | 1 Home | Show the top of the page | "LabSide doesn't replace your teacher. It helps you do the lab yourself." |

If you film real liquid for the Color Watch shot, say that it is real, and show what happened even if it did not work.

## Free ways to record on Windows

- **Snipping Tool** (easiest): press Win+Shift+R, select the browser window, turn on the microphone and system audio, then Start.
- **Xbox Game Bar:** click the browser window, then press Win+Alt+R to start and stop. Win+Alt+M turns the microphone on or off. Videos go to Videos > Captures.
- **Clipchamp:** comes with Windows 11. Use it to record, trim, add captions and export at 1080p for free.

Do a 10-second test first. Play it back and check that you can hear both your voice and the Color Watch tone.

Add captions, because this is an accessibility project. Read them through and fix any mistakes.

## Put it on YouTube

1. At https://studio.youtube.com choose Create > Upload videos.
2. Title it "LabSide demo" and set Visibility to **Unlisted**. Anyone with the link can watch, but it does not show up in search.
3. Open the link in a private window to check that it plays.
4. Put the link in the video line of `submission/devpost.md` and `SUBMISSION.md`.
