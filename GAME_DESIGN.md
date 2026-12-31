# Cyber Kavach: Game Design and Build Tracker
*(Working title. Single source of truth for the Owner, the Designer AI and any Coding Agent.)*

## 0. HANDOFF STATUS (read first, update after every step)
- **Current step:** 2
- **Last completed step:** 1 (approved by Owner)
- **Current milestone:** Shared gameplay engine + Level 1, following Owner-approved Revision 3
- **Next action:** Owner reviews Step 3 persistence and scam-card work. Keep Step 2 unapproved until an unbriefed player completes the Level 1 acceptance test.
- **Open bugs:** Owner reports that Level 1 passed a manual playtest; the unbriefed-player test remains pending. The fictional demo-account disclosure route is approved as a design, but is intentionally not implemented yet. Detailed Levels 2–10 flows still need to be copied from the exact approved Revision 3 source.
- **Approval note:** Revision 3 design is approved. This does not change the approval state of Step 2 or any existing home/map edits.
- **Design source note:** The shared Revision 3 rules and Level 1 details are recorded below. The full scene-by-scene text for Levels 2–10 is not present in the project files; do not infer or shorten it. Add it from the exact approved source before building those levels.
- **Levels 1–10 milestone status:** Step 3 (Save progress and scam cards) is implemented and awaiting Owner review. Step 2 (Level 1) remains unapproved.
- **Screen 2 update:** hero selection remains as designed; build-step approval markers are unchanged.
- **Level map update:** the winding chapter journey remains as designed; build-step approval markers are unchanged.

To resume with a new agent, share the whole project folder and say: "Read GAME_DESIGN.md. I am on Step N."

## 1. Roles
- **Owner:** tests each step and passes messages between the others.
- **Designer AI:** design, level content, instructions.
- **Coding Agent:** builds, one step at a time.

## 2. Vision
An ordinary Indian citizen goes from knowing nothing about cyber fraud to being able to spot it, stop it, report it and help others. The player learns by making choices and seeing consequences safely.

**Audience:** adults of all ages, including first-time smartphone users and senior citizens.

**Principles**
1. Show, don't lecture. A lesson comes after the choice.
2. Every level takes 2 to 4 minutes.
3. Never shame the victim. Smart people get scammed.
4. Some messages are genuine, so the player cannot win by rejecting everything.
5. Simple language, large text, mobile first.

## 3. Story and hero
The player is **Sharma ji** or **Sunita ji** (player's choice), who has just bought a first smartphone. A friendly guide, **Cyber Didi**, speaks briefly when needed and after play. The recurring villain group, **The Jaal Gang**, gets smarter in each chapter.

## 4. Core mechanics
| Mechanic | What the player does |
|---|---|
| Phone simulator | Receives fake SMS, chats, calls, emails and apps inside the game |
| Choices with consequences | One wrong tap drains money, leaks data or locks the account |
| Red flag hunt | Taps suspicious parts of a message |
| Pressure timer | Scammer rushes the player; pausing to verify is rewarded |
| Rewind | Replays the mistake to see the safe move |
| Golden Hour | After a loss, does the recovery actions in order against a clock |
| Evidence locker | Collects screenshots, transaction ID (UTR), number, time |
| Practice complaint | Fills a mock complaint form |
| Scam cards | Each level unlocks a card: trick, warning sign, defence |

**Rules for every level**
- Make the player act inside the simulated phone and see the result. Do not wrap a quiz in a phone frame.
- For a call, start on a ringing screen with Accept and Decline. Let the player hang up while the call is live, and offer the relevant phone actions such as opening a message or app.
- Keep scene flow, caller lines, timed events, actions and consequences in level JSON. Screens render the data and do not hard-code a level's story.
- Keep in-play text short. Save explanations for the end, at no more than two short lines.
- Show a visible countdown when a scammer applies time pressure, and let the scammer's pressure rise as it runs down. Vary caller lines and timing on replay.
- Reward safe actions and spotted clues with score and stars. Show consequences as simulated phone activity, then let the player flip open the scam card.
- Give the player a clear action at every moment, including a way to end a simulated call.
- Start sound and vibration only after a player gesture. Provide a mute control and respect reduced-motion settings.

### Owner-approved Revision 3 rules for Levels 1–10
- Reset Money, Personal Data and Peace of Mind to 100 at the start of each level. Meters do not carry between levels.
- If any meter reaches zero, lock further gameplay actions and show the level's terminal outcome. Keep the one-per-run Rewind action available when that level provides it.
- A two-tap unsafe interaction counts as one unsafe action for the unsafe-action point penalty.
- Shared scoring for Levels 1–5 and 7–10: +10 for each distinct spotted clue (up to 30 clue points), +25 for a safe action, +20 for verification, +25 for a correct simulated report, and -20 for an unsafe action or -10 for an incorrect report. Clamp the score to 0–100.
- Level 6 uses its special classification scoring: +10 for each correctly classified message, +5 for each valid red flag (up to 30), +20 for correct reporting, -15 for a false positive, -10 for a missed fraudulent message and -20 for an unsafe action. Clamp the score to 0–100.
- Level 6 three-star acceptance is strict: classify all six messages correctly, keep Money and Data at 100, report all three fraudulent messages, leave all genuine messages unreported, and take no unsafe actions.
- Timers use active play time. Pause them when the app is backgrounded or settings are open; resume when play resumes. A timeout follows the level's explicit JSON outcome.
- Allow one Rewind per run. Restore the state at the rewound decision, including meters and score; keep clues already spotted. Replay starts a new run and selects the next dialogue/timing variant while retaining the best score and stars for the level. Durable saving belongs to the progress-saving milestone.

### Level 1 approved flow and acceptance details
- Start with a fictional incoming call. The player may decline, accept, hang up at any point, open the SMS, read the fake OTP, use the practice keypad, open the fictional bank app, or return to the live call. Caller dialogue and timing vary across three replay variants.
- The 45-second timer starts on Accept, follows the player through the simulated phone, and pauses while the app is backgrounded. If it expires, the simulated call ends safely and the player may continue to verify/report.
- Arguing is one optional action: it reduces Peace of Mind by 15, shows a short caller reply, and returns the player to the call with the other phone actions available.
- Sharing the game's fake OTP starts this exact sequence: first simulated debit alert and Money 100→70; second debit alert and Money 70→0; villain celebration; terminal loss outcome; Rewind remains available. Rewind restores the state before OTP submission, keeps spotted clues and can be used once.
- Hang up/decline protects the practice balance and earns up to two stars. For three stars, hang up, call the fictional number printed on the practice card, then use the simulated report action. No call or report leaves the game.
- The scam card is shown after an ending and opens only when tapped. Post-play copy stays to two short lines at most.

**Meters:** Money, Personal Data, Peace of Mind.
**Stars:** 1 = survived, 2 = protected money and data, 3 = also reported correctly.
**Ranks:** Naya User, Satark Nagrik, Cyber Rakshak, Cyber Guru.

## 5. Earlier 30-level concept inventory
This table predates the Owner-approved Revision 3 blueprint for Levels 1–10. Treat it as a legacy concept list, not as the implementation specification. Do not implement Levels 2–10 until their complete approved Revision 3 scene flows are persisted in this document.
Tricks used by scammers: Greed, Fear, Urgency, Trust, Curiosity, Sympathy.

| # | Level | Trick | Wrong step leads to | Safe action |
|---|---|---|---|---|
| **A** | **Basics** | | | |
| 1 | The OTP call | Urgency | Account emptied | Never share OTP; hang up |
| 2 | Lottery SMS | Greed | "Processing fee" lost | Ignore and report |
| 3 | Weak password | Curiosity | Account takeover | Strong, unique password and 2-step verification |
| 4 | KYC expiry link | Fear | Bank login stolen | Check in the official app or branch |
| 5 | QR to "receive" money | Greed | Money debited | No QR scan or PIN is needed to receive |
| 6 | Boss round: mixed inbox | All | Lost meters | Sort genuine from fake |
| **B** | **Daily life** | | | |
| 7 | UPI collect request | Trust | Money sent | Read before approving |
| 8 | Fake customer care number | Trust | Fraud via "helper" | Use numbers from official app or card |
| 9 | Screen sharing app | Trust | Phone watched, money taken | Never install for a caller |
| 10 | Electricity cut tonight | Fear | Payment lost | Verify with the official provider |
| 11 | Courier and customs fee | Curiosity | Card details stolen | Track on official site |
| 12 | Wedding invite APK | Curiosity | Malware reads SMS | Do not install files from chats |
| **C** | **Emotional traps** | | | |
| 13 | Friend needs money | Sympathy | Money sent to impostor | Call the friend on the saved number |
| 14 | Cloned voice of a child | Fear | Panic transfer | Family code word, call back |
| 15 | Work from home tasks | Greed | Growing "deposits" lost | Real jobs do not charge you |
| 16 | Instant loan app | Urgency | Contacts stolen, extortion | Check lender is RBI regulated |
| 17 | Online romance | Trust | Repeated money requests | Never pay someone unverified |
| 18 | Video call blackmail | Fear | Endless extortion | Do not pay, keep evidence, report, tell someone trusted |
| **D** | **Advanced traps** | | | |
| 19 | Digital arrest | Fear | Life savings transferred | No such arrest exists; disconnect |
| 20 | Stock tip group | Greed | Fake profits, no withdrawal | Use registered brokers only |
| 21 | Deepfake scheme ad | Trust | Fee and data lost | Check official government sites |
| 22 | SIM swap | Confusion | OTPs go to fraudster | Call operator and bank at once |
| 23 | Money mule offer | Greed | Player faces a police case | Never lend your account |
| 24 | Boss or CEO message | Urgency | Office money lost | Confirm by a second channel |
| **E** | **Fight back** | | | |
| 25 | Money is gone: Golden Hour | Recovery | Money moves on | 1930, bank, portal |
| 26 | Build the evidence | Recovery | Weak complaint | Save UTR, screenshots, numbers |
| 27 | File and track | Recovery | Case stalls | Note acknowledgement number, follow up |
| 28 | The bank says no | Recovery | Gives up | Written complaint, then RBI Ombudsman |
| 29 | The recovery scam | Hope | Cheated twice | Never pay to get money back |
| 30 | Final: protect the mohalla | All | Neighbours fall | Spot, stop, report, teach |

## 6. Real-world facts used in the game
Checked on 31 Dec 2026, mostly from secondary sources. **Verify against official sites before public release.**
- Money lost: call **1930** at once, inform the bank through its official number, and file at **cybercrime.gov.in**.
- Suspicious call or message with no loss: report on **Chakshu** at sancharsaathi.gov.in.
- Police, CBI, customs and judges do not arrest anyone over a video call.
- RBI rules effective 1 Jan 2027: reporting within 5 calendar days matters. In third-party breach cases it can mean zero liability. A one-time compensation for small frauds (loss up to Rs 50,000) is 85% of net loss, maximum Rs 25,000, with conditions.
- The game must never promise a refund. The message is: **report immediately**.
- Emotional distress (levels 16 to 18): mention Tele-MANAS 14416.

## 7. Content safety rules
- Fictional banks, people and brands. No real logos.
- Fake links use `.example` domains. Fake phone numbers are visibly fake (e.g. 00000-12345).
- The game never asks for real names, numbers, OTPs, passwords or bank details.
- No real calls or links from inside scenarios.
- In-game reporting actions stay simulated; do not send a real report or transmit scenario data.
- Simulated OTP entry accepts only the fake OTP shown inside that level. Never collect or transmit entered digits.
- Sound and vibration are local interface effects. Never access the microphone or send scenario activity to a server.
- Level 18 is non-explicit: no images, only text.
- Teach warning signs, not how to run a scam.

## 8. Tech plan
- Mobile-first web app (installable, works offline). HTML, CSS, TypeScript, Vite. No backend in v1.
- Levels are **data files** (`/content/levels/level-01.json`), so new levels need no engine changes.
- Text kept separate for English and Hindi.
- Progress saved on the device only.

### Final home screen design
- `home_reference.png` is the visual target. Use `home_wide.png` as the wide-screen artwork and `home_phone.png` on phones; ship compressed WebP copies for the app.
- Render the title `CYBER KAVACH`, the subtitle `Learn to protect your digital world`, the PLAY button and the settings gear as HTML and CSS over the artwork.
- PLAY opens Sharma ji and Sunita ji selection, then the level map.
- Settings provide sound on/off and English/Hindi selection. Store those preferences on the device only.
- Keep the home motion gentle: use only a very slow, faint shield glow. The red threads are already in the artwork; do not draw or animate another set. Turn the glow off for reduced-motion preferences.
- Keep the title and PLAY button smaller, lighter in weight and shadow, and visually integrated with the artwork.
- Fit the artwork without cropping either character. At 360px wide, keep both heroes' faces and all interface text visible.

### Hero selection screen design
- Use a warm cream-to-deep-blue vertical gradient, with a back arrow and settings gear above the centered, outlined cream-gold heading “Who will you play as?”
- Show two tall, side-by-side cards from 360px upward. Use replaceable transparent assets at `/images/hero-him.png` and `/images/hero-her.png`, with no drawn faces and no visible sparkle from the source image.
- Place HIM and HER name plates at the card bottoms. A selected card gets a gold edge, soft glow and shield tick; the other stays pale blue-grey.
- Keep CONTINUE disabled until a hero is chosen. Preserve the hero choice and English/Hindi setting locally, then open the level map.
- Keep the figures, heads, phones and controls visible without scrolling on a normal phone. Use native buttons with visible focus and pressed state for keyboard and screen-reader support.

### Level map journey design
- Show one chapter at a time on the same cream-to-deep-blue palette as hero selection, with gold chapter arrows and a winding path of round level markers.
- The current level glows and shows the chosen Sharma ji or Sunita ji figure. Locked levels use a clear padlock icon. Show up to three earned stars under each level.
- Remove the old map header and footer. Keep compact back and settings controls, and make chapter arrows usable with keyboard and screen readers.
- Prioritize a 360px phone layout, then scale the same trail for desktop. Until the save-progress step is built, earned stars stay visible only for the current visit.

## 9. Build steps
Mark `[x]` only after the Owner has tested and approved.

- [x] **Step 1. Skeleton.** Project setup, home screen, hero choice, level map. *Test:* opens on phone; only Level 1 is unlocked.
- [ ] **Step 2. Level engine + Level 1.** Action-led simulated phone, JSON scene flow, call timer, consequences, score, stars and replay. *Test:* an unbriefed player can act, feels the pressure and asks to replay.
- [ ] **Step 3. Save progress, scam cards.** *Test:* close and reopen; progress stays.
- [ ] **Step 4. Levels 2 to 6**, including red flag hunt and mixed inbox. *Test:* finish Chapter A.
- [ ] **Step 5. Polish and Hindi.** Language switch, sound toggle, large text. *Test:* a family member plays without help.
- [ ] **Step 6. Levels 7 to 12**, pressure timer.
- [ ] **Step 7. Levels 13 to 18.**
- [ ] **Step 8. Levels 19 to 24.**
- [ ] **Step 9. Levels 25 to 30**, Golden Hour, evidence locker, mock complaint.
- [ ] **Step 10. Release.** Offline install, fact check, accessibility check, hosting.

## 10. Levels 1–10 development milestones
This roadmap is separate from the original 30-level build steps above. A milestone stays unchecked until the Owner tests and approves it.

- [ ] **Milestone 1. Close Level 1.** Keep the approved one-star disclosure branch as a documented design until the Owner separately authorizes implementation. Run the unbriefed-player test; record what the player taps, where they hesitate, whether pressure is felt and whether they ask to replay. Step 2 remains unapproved until this acceptance test passes and the Owner approves it.
- [ ] **Milestone 2. Persist the complete approved specification.** Copy the exact Revision 3 shared rules and all ten scene-by-scene level specifications, dialogue variants, outcomes and acceptance tests into this file. Preserve the 30-level roadmap above. Current project files do not contain the full detailed Levels 2–10 text.
- [ ] **Milestone 3. Save progress and scam cards.** Store completed levels, independent best score/stars, unlocked levels and cards locally. *Test:* finish any Level 1 ending, refresh/reopen, and verify progress and card access; replay without losing best results; malformed or unavailable storage does not crash the game.
- [ ] **Milestone 4. Levels 2–5.** Build only from their exact approved Revision 3 flows after those flows are persisted. *Test:* play each safe and unsafe route.
- [ ] **Milestone 5. Level 6 boss round.** Build the mixed inbox from the approved scoring and classification specification. *Test:* correct and incorrect classifications, reports, unsafe actions and strict three-star conditions.
- [ ] **Milestone 6. Levels 7–10.** Build only from their exact approved Revision 3 flows. *Test:* play each safe and unsafe route.
- [ ] **Milestone 7. Integration and final QA.** Verify progression, persistence, replay, languages, accessibility and 360px/desktop layouts across Levels 1–10.

## 11. Later ideas
Daily "Scam or Safe?" challenge, family leaderboard, certificate, more regional languages, voice narration, new scam packs.

## 12. Change log
- v1 (31 Dec 2026): first design.
- 31 Dec 2026: finalized the responsive illustrated home screen and its navigation, settings and motion rules. Step 2 approval status is unchanged.
- 31 Dec 2026: redesigned hero selection with transparent replaceable figures, accessible card selection and saved hero choice. Build-step approval statuses are unchanged.
- 31 Dec 2026: replaced the multi-chapter level list with a responsive winding chapter trail, chapter navigation, a selected-hero marker, explicit locks and in-visit star display. Build-step approval statuses are unchanged.
- Owner approved Revision 3 for the Levels 1–10 design. Updated shared meter, scoring, timer, rewind and progression rules and the implementation milestones. Step 2 remains unapproved pending Owner playtest.
- 31 Dec 2026: created a pre-Step 3 WIP checkpoint containing the full pre-existing working tree, then implemented local progress persistence, level unlocks, best score/stars and the saved scam-card library. Step 3 remains unchecked pending Owner review; Step 2 remains unapproved.
