# Cyberly: Game Design and Build Tracker
*(Working title. Single source of truth for the Owner, the Designer AI and any Coding Agent.)*

## 0. HANDOFF STATUS (read first, update after every step)
- **Current step:** Levels 1–10 gameplay (Owner-requested implementation)
- **Last completed step:** 1 (approved by Owner)
- **Current milestone:** Level 3 is implemented; Level 4 is next in the requested sequence.
- **Next action:** Finish Levels 4–10 one at a time, run the automated routes after each, and leave owner playtesting pending.
- **Open issues:** Automated engine route and production build checks pass. Hands-on browser/device playtesting, accessibility observation and the unbriefed-player test remain pending. No approval status is changed by this implementation.
- **Approval note:** Revision 3 design is approved. This does not change the approval state of Step 2 or any existing home/map edits.
- **Design source note:** Shared Revision 3 rules remain in force unless the Owner's latest brief explicitly changes the scenario or safety flow. Detailed implementation specifications for Levels 2–10 are recorded below from the latest Owner brief; Owner testing and approval remain pending.
- **Latest level checkpoint:** Level 2 — `5ca57ec`; Level 3 is the current checkpoint.
- **Levels 1–10 milestone status:** Levels 1–3 are playable in the shared JSON engine with English/Hindi content. Build and automated safe/unsafe/report route checks pass; all approval markers remain unchanged.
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
- Keep in-play text short. At the end, show four brief cards matched to the player's route: what went well, what could have gone wrong or did go wrong, one habit, and what to do in real life.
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
- The latest Owner brief extends the opening: start on a fictional short-video feed at home, then show an incoming unknown-number call while scrolling. The player may decline, accept, hang up at any point, open the SMS, read the fake OTP, use the practice keypad, open the fictional bank app, or return to the live call. Caller dialogue and timing vary across three replay variants.
- The 45-second timer starts on Accept, follows the player through the simulated phone, and pauses while the app is backgrounded. If it expires, the simulated call ends safely and the player may continue to verify/report.
- Arguing is one optional action: it reduces Peace of Mind by 15, shows a short caller reply, and returns the player to the call with the other phone actions available.
- Sharing the game's fake OTP starts this exact sequence: first simulated debit alert and Money 100→70; second debit alert and Money 70→0; villain celebration; terminal loss outcome; Rewind remains available. Rewind restores the state before OTP submission, keeps spotted clues and can be used once.
- A separate one-star route uses only the prefilled fictional demo account ID: Personal Data falls 100→70, Money and Peace of Mind stay at 100, then hang up without reporting. This earns exactly one star. No player-entered details are accepted.
- Hang up/decline protects the practice balance and earns up to two stars. For three stars, hang up, call the fictional number printed on the practice card, then use the simulated report action. No call or report leaves the game.
- The scam card is shown after an ending and opens only when tapped. The four short reflection cards replace a long explanation.

### Owner-requested end-to-end game flow
Every level starts in an ordinary fictional activity, interrupts it with a distinct suspicious event, lets the player use simulated device actions, shows the consequence, and ends with four short reflection cards: **What you did well**, **What could have gone wrong / what went wrong**, **One habit**, and **What to do in real life**. The reflection variant must match the player's actual ending path. Do not use a standalone “choose the right answer” quiz screen. Include at least one believable genuine message, contact or notice in each level so that blanket rejection is not the safe route.

Shared safety and progression rules:
- Levels 1–9 have no real loss. A correct simulated report of suspicious calls/messages uses a practice-only Chakshu action. Level 10 starts after a simulated loss: its practice path is 1930, the bank through its official number, saving proof, and a practice complaint at cybercrime.gov.in. Never route a loss case to Chakshu as the response to the financial loss.
- All banks, apps, people, account identifiers, transaction references, messages and phone numbers inside the game are fictional. The sole prefilled OTP is game-only. Never request user-entered personal, account, OTP, password, identity or payment data. All 1930, bank and portal actions are inert practice screens; no phone call or external link is launched.
- Reset all three meters to 100 at each level. Use the shared scoring above. Keep one Rewind per run after an unsafe action; restore the state just before the latest unsafe decision, retain found clues, and do not erase best saved results. The existing safe route gives at least one star, a clean safe route gives at least two, and the full safe/verification/report route gives three where the scenario permits reporting.
- Use the current JSON engine for every scene and localized line. Provide English and Hindi copy for all displayed level content, including reflections. Levels with a live call use a visible timer and pause it when the app is backgrounded or settings are open. Non-call levels do not show a timer.

### Level 2 — KYC message (fear and urgency)
- **Ordinary start:** a fictional banking app shows a genuine monthly statement notice; a separate SMS says the account will close today and includes a `.example` practice link.
- **Flow:** read the SMS → inspect the sender/link → either open the fictional bank app directly, ignore/block, or tap the practice link. The fake page offers a prefilled demo-only “continue” action; it has no text fields.
- **Safe branches:** open the bank app directly and see “No action needed”; optionally report the suspicious SMS in the practice Chakshu screen. Declining without opening the link protects the account but earns fewer verification/report points.
- **Unsafe branch:** tap the link and press the prefilled demo continue button. Personal Data −30; show a simulated credential-warning/lockout notice, then allow hang-up/close and report. No real credentials are shown or collected.
- **Lesson / acceptance:** distinguish a real statement notice from an urgent link; demonstrate direct-app verification and the no-loss report path. Test safe decline, verified report, unsafe tap, unsafe rewind, and a genuine notice that should not be reported.

### Level 3 — QR refund (marketplace doubt)
- **Ordinary start:** the player is chatting about a fictional sofa listing. A genuine buyer asks a normal question about pickup; another message from the buyer asks the seller to scan a QR “to receive” a refund/payment.
- **Flow:** read the buyer chat → inspect the QR preview (practice-only; no camera) → choose to dismiss it, continue discussing pickup, or press the mock “approve collect request” action.
- **Safe branches:** keep the conversation on pickup/cash-on-pickup terms, decline the QR, then report the suspicious request in practice. A genuine pickup message remains available and is not a scam.
- **Unsafe branch:** approve the clearly fictional collect request. Money −25 and Peace of Mind −10; show a simulated outgoing payment notification. Offer rewind, then a safe stop/report route.
- **Lesson / acceptance:** payment QR/collect request is not a way to receive money; no PIN entry is requested from the player. Test normal pickup, safe decline/report, unsafe approval/rewind, and no false-positive report of the genuine pickup chat.

### Level 4 — Fake customer care (trust and remote access)
- **Ordinary start:** a fictional utility app shows a genuine service-status notice. The player opens a search-like list; one result is an ad using “help desk,” and one is the app’s built-in official support tile.
- **Flow:** inspect results → choose the built-in support screen or the fake number → if the fake practice call is accepted, hear a request to install a screen-sharing tool and approve access. Live-call lines escalate under a 45-second active-play timer.
- **Safe branches:** hang up the fake caller, use built-in support to confirm the account is fine, and report the number in practice. The official support tile is genuine.
- **Unsafe branch:** press “Allow practice screen share.” Personal Data −35 and Peace of Mind −10; show a simulated screen-observation warning, then end the call and offer rewind.
- **Lesson / acceptance:** find support from inside the known app, never grant remote viewing to an unsolicited agent. Test genuine support, fake call safe route/report, unsafe permission/rewind, timer pause and timeout.

### Level 5 — Wedding invite file (curiosity)
- **Ordinary start:** a family group has a genuine wedding photo and a normal text invitation. A new sender adds a fictional file named `Invite.apk` in the simulation and says it contains the venue map. The file never downloads or installs.
- **Flow:** inspect the chat attachments → open the safe image/ordinary invitation or view the APK warning screen → choose cancel, report, or install the practice app.
- **Safe branches:** view the image, keep the invitation as a normal message, do not install the APK, and report the suspicious file. The genuine image is safe.
- **Unsafe branch:** install the simulated APK. Personal Data −30 and Peace of Mind −10; show a simulated SMS-access warning, then offer rewind and report. No actual file is downloaded or installed.
- **Lesson / acceptance:** an APK is an installable app, not an invitation image; verify the sender through a known family chat. Test genuine image, safe report, unsafe install/rewind.

### Level 6 — Friend in trouble (sympathy)
- **Ordinary start:** the saved contact “Riya · saved number” sends a genuine photo from a family event. A new number using Riya’s public profile photo messages that their phone is broken and urgently asks for a transfer.
- **Flow:** compare both chats → call the saved contact inside the inert practice interface, message the new number, transfer demo money, or report/block the new number.
- **Safe branches:** verify using the saved contact route; Riya confirms the new number is not hers. Stop and report the impersonation in practice. Do not report the genuine saved contact.
- **Unsafe branch:** send the prefilled fictional demo transfer. Money −35 and Peace of Mind −10; show simulated transfer confirmation and provide rewind/report.
- **Lesson / acceptance:** verify urgent money requests through an already-known channel, even when a familiar photo is used. Test genuine saved contact, safe verify/report, unsafe transfer/rewind, and no blanket blocking of all contacts.

### Level 7 — Paid tasks (greed)
- **Ordinary start:** a fictional short-video feed contains a genuine local library volunteer post and a “three easy tasks, instant income” reel. The task board first shows a small practice reward, then asks for a deposit to unlock the next task.
- **Flow:** view the reel/task board → inspect the terms and reward history → continue the no-deposit volunteer post, leave, report the deposit request, or press the demo deposit action.
- **Safe branches:** decline the deposit, keep the genuine volunteer post, and report the suspicious paid-task offer. Do not report the genuine post.
- **Unsafe branch:** confirm the prefilled practice deposit. Money −25 and Peace of Mind −10; show a simulated “withdrawal locked” notice, then offer rewind/report.
- **Lesson / acceptance:** a request to pay in order to earn/withdraw is a warning; check terms and never pay to unlock a promised reward. Test genuine post, safe report, deposit/rewind.

### Level 8 — Lottery video (celebrity impersonation)
- **Ordinary start:** a fictional creator feed includes a genuine public-safety clip and a lottery video using an invented celebrity name and a promised prize. The caption asks for a processing fee.
- **Flow:** inspect the account badge/details → check the prize claim inside a fictional official-rules panel → ignore/report the impersonation, or press the demo fee action.
- **Safe branches:** identify that the account is not the fictional verified creator profile, do not pay, and report the suspicious communication in practice. The public-safety clip is genuine.
- **Unsafe branch:** pay the practice processing fee. Money −20 and Peace of Mind −10; show a simulated fee receipt followed by a second-fee demand, then offer rewind/report.
- **Lesson / acceptance:** a celebrity image or video is not proof of a real prize; fees demanded to claim a prize are a warning. Test genuine clip, safe verify/report, unsafe fee/rewind.

### Level 9 — Digital arrest (fear)
- **Ordinary start:** the fictional courier app has a genuine parcel-status update. An unknown number starts a video call, claims to be a police officer investigating that parcel, and demands the player stay on camera and transfer a “clearance deposit.”
- **Flow:** answer or decline → if answered, caller lines arrive over a 60-second active-play timer → hang up, open the courier app directly, alert a trusted contact, report, or press the practice transfer action.
- **Safe branches:** end the call, verify the parcel in the known courier app, tell a trusted contact, and report the suspicious call in practice. The courier update is genuine and needs no fee.
- **Unsafe branch:** make the demo transfer. Money −40 and Peace of Mind −15; show a simulated payment alert, then offer rewind/report.
- **Lesson / acceptance:** do not obey a caller who claims authority and demands secrecy/payment; verify parcel details in its known app and report the call. Test decline, safe verified/report route, unsafe transfer/rewind, timeout and timer pause.

### Level 10 — Money is gone (recovery and evidence)
- **Ordinary start:** the fictional bank practice app displays a simulated unauthorized transfer and a genuine account-security notice. The practice Money meter falls by 35 to make the loss visible.
- **Flow:** preserve the transaction alert and reference in the practice evidence locker → use the inert “practice call 1930” action → contact the fictional bank using its number shown in the practice app → complete a report preview for cybercrime.gov.in with prefilled fictional details → submit a practice-only report. A fake “recovery helper” message offers to get the money back for a fee.
- **Safe route:** save the practice proof, contact 1930 and the bank promptly, file the practice cybercrime.gov.in complaint, and reject/report the recovery-fee message. Each action produces a local simulated receipt; nothing is sent.
- **Unsafe branch:** pay the simulated recovery fee or discard the evidence. Money −15 or Personal Data −20; show why delaying or paying a recovery agent risks further loss. Rewind returns to the prior practice action.
- **Lesson / acceptance:** after financial loss, contact 1930 and the bank immediately, save evidence, and report through cybercrime.gov.in; never pay an unsolicited recovery helper. Chakshu is not the loss-response route. Test each recovery action, saved proof, safe rejection of the helper, unsafe fee/rewind, and that no external call/link or real personal-data field exists.

### Levels 1–10 implementation acceptance
- Open each level from its map node after normal progression; verify saved completion unlocks exactly the next level and preserves best score/stars/card across replay.
- Use the hidden `?test=levels` selector to open any level without changing unlock state. It is for local testing and stays hidden in normal use.
- In each level, play at least one safe route and one unsafe route; verify meter changes, consequence screen, matching four-card reflection, scam card, score/stars and replay. Verify one genuine message/contact remains usable and is not falsely treated as a scam.
- Check English and Hindi, keyboard activation, accessible action names, and a 360px viewport. Verify all simulated reporting/phone steps stay local and inert.

**Meters:** Money, Personal Data, Peace of Mind.
**Stars:** 1 = survived, 2 = protected money and data, 3 = also reported correctly.
**Ranks:** Naya User, Satark Nagrik, Cyber Rakshak, Cyber Guru.

## 5. Earlier 30-level concept inventory
This table predates the Owner-approved Revision 3 blueprint for Levels 1–10. Treat it as a legacy concept list, not as the implementation specification. The current 1–10 owner-requested flows are specified above and implemented in localized JSON.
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
- Render the title `CYBERLY`, the subtitle `Learn to protect your digital world`, the PLAY button and the settings gear as HTML and CSS over the artwork.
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

- [ ] **Milestone 1. Close Level 1.** The at-home feed, live unknown-number call, unsafe outcomes, exact one-star demo-ID route and personalized reflection cards are implemented. The unbriefed-player acceptance test is still pending. Record what the player taps, where they hesitate, whether the pressure is felt and whether they ask to replay. Step 2 remains unchecked until owner acceptance.
- [ ] **Milestone 2. Persist the complete specification.** The shared rules and Level 1–10 scenarios, actions, branches, consequences and acceptance checks are recorded above. The original 30-level roadmap is preserved. This milestone remains unchecked pending Owner review.
- [ ] **Milestone 3. Save progress and scam cards.** Local completion, independent best score/stars, unlocks and card saving are implemented. Automated checks cover persistence, replay preservation, corrupted data and unavailable storage. Owner refresh/reopen testing remains pending.
- [ ] **Milestone 4. Levels 2–5.** Levels 2–3 are implemented; Levels 4–5 remain. Keep distinct ordinary-life settings, actions, safe/unsafe branches, practice reporting and bilingual reflection cards. Automated routes pass for implemented levels; Owner playtesting remains pending.
- [ ] **Milestone 5. Level 6 — Friend in trouble.** Pending. Add saved-contact verification, new-number impersonation, safe reporting and a fictional unsafe transfer. Test both routes.
- [ ] **Milestone 6. Levels 7–10.** Pending. Add paid tasks, lottery video, digital-arrest call and post-loss recovery flows. Test each safe and unsafe route.
- [ ] **Milestone 7. Integration and final QA.** Pending. Verify progression, persistence, replay, languages, accessibility and 360px/desktop layouts across all ten levels.

## 11. Later ideas
Daily "Scam or Safe?" challenge, family leaderboard, certificate, more regional languages, voice narration, new scam packs.

## 12. Change log
- v1 (31 Dec 2026): first design.
- 31 Dec 2026: finalized the responsive illustrated home screen and its navigation, settings and motion rules. Step 2 approval status is unchanged.
- 31 Dec 2026: redesigned hero selection with transparent replaceable figures, accessible card selection and saved hero choice. Build-step approval statuses are unchanged.
- 31 Dec 2026: replaced the multi-chapter level list with a responsive winding chapter trail, chapter navigation, a selected-hero marker, explicit locks and in-visit star display. Build-step approval statuses are unchanged.
- Owner approved Revision 3 for the Levels 1–10 design. Updated shared meter, scoring, timer, rewind and progression rules and the implementation milestones. Step 2 remains unapproved pending Owner playtest.
- 31 Dec 2026: created a pre-Step 3 WIP checkpoint containing the full pre-existing working tree, then implemented local progress persistence, level unlocks, best score/stars and the saved scam-card library. Step 3 remains unchecked pending Owner review; Step 2 remains unapproved.
