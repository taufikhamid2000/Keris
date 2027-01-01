# Research

1. How similar games guide players
2. Loading screen and main menu
3. Exercise: effort, rest and daily limits
4. Kampung Baru on foot

## Pending features · 1 January 2027

Start with the player’s problem. Check what Keris already does, then use a relevant comparison or a focused investigation to recommend a small change, explain its drawback or suggest leaving things alone.

**First finding on trust and theft.** The tester reported six thefts and sales for eight pitis in Upeh (INBOX.md, L5). In `jetty/src/wanted.js`, when the player is not hunted and every guard is over 85 m away, theft can lower trust only as far as zero. A new player already at zero would see no change on a trust meter. Higher trust also helps pursuit cool down.

Before choosing a penalty or a display, compare the same theft at zero and positive trust, near and far from guards. Record what the seller does, what the player sees and whether the goods can be sold straight back into the market. A penalty on arrest alone would miss thefts that never trigger pursuit. The tester’s later escalation still needs investigation.

## Briefs for Codex to build · 1 January 2027

The owner asked Claude to research these. Codex builds A to D and the Claude coder builds E. Measured on 5ba9363 in software Chromium. Fixes A and B were tried in a throwaway copy, where `npm run test:fast` passed 224 of 224. Nothing in `jetty/src` has changed.

### A. Bug 44: a palm or lamp post hides him in the lane

- **Player problem:** standing still at (28.1, 14.3) and looking towards (27.9, 13), the palm covers him completely.
- **Cause:** in 1511 the `plant` shader already cuts away what stands between the camera and him. In 2026 `green()` and `pipe()` in `yard.js` put palms and posts into the yard's `plain` material, which has no such cut. `now.js` also sets `uHeroB.w` to 0, so the 1511 cut is off there.
- **Recommendation:** give `skin()` in `yard.js` the same cut, with its own uniform for where he stands. The camera does not move, so nothing can jump.

```glsl
if(uWho.w>.5){ vec3 ca=uWho.xyz-cameraPosition;
  float t=clamp(dot(vWPos-cameraPosition,ca)/max(dot(ca,ca),.01),0.,1.), veil=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  if(t<.88&&length(vWPos-cameraPosition-ca*t)<.28+.42*veil) discard; }
```

  It goes before `#include <map_fragment>`. In `look()` in `now.js`, before `follow(dt)`, set it to `(x, Y + ground + 0.95, z)`, with `w` 1 only when `boom > 0.55` and he is outside.
- **Result in the copy:** he can be seen at both of the tester's spots. The porch and the open lane looked the same as before.
- **Drawback:** the blocking thing looks grainy, not smoothly clear. Anything else in the yard material, such as a fence, is cut too when it stands in the way. Frame time was not measured.
- **Accept when:** he is visible standing still at (28.1, 14.3) towards (27.9, 13) and at (4, 17.3) towards (0, 8), and the palm and post are whole again once the camera turns clear.

### B. L7 and L8: trees in houses and in the market lane

- **Cause:** `grows()` in `wilds.js` returns jungle trees before it asks `taken()`, and it never looks at `AISLES`.
- **Recommendation:** just before `const J = jungle(x, z)`, return null when `taken(x, z, 2.2)` or when any `AISLES` line is closer than 2 m.
- **Result in the copy:** `node tests/play/sense.mjs` went from 26 odd things to 20. All four trees in houses and both walkers inside the trunk are gone. Trees are picked by place, so the others stay where they are.
- **Drawback:** a few jungle trees close to houses disappear. No picture was taken.

### C. L9: boats far from water

Four entries in `BOATS` in `towns.js` are 14 to 24 m from the river. My first spots, on the bank, were wrong: the common sense engineer saw the boats hang in the air, because the bank is too steep. Let them float beside the bank instead, as moored boats do. The game already rocks boats that sit in water.

| Now | Move to | Angle |
| --- | --- | --- |
| (-166, -36), big | (-146, -31.9) | 2.92 |
| (-163, -52) | (-146, -52) | -3.04 |
| (-160, -84) | (-146, -85.6) | -3.05 |
| (118, -430) | (101, -473) | 2.34 |

- **Common sense:** the last one goes to the side of the river where the nearest hut and the fields road are, so a farmer can own it.
- **Checked:** the big one was seen in a picture and looked right. The other three come from depth numbers and the line of the bank, with no picture.
- **Accept when:** a picture of each shows it in the water, along the bank, with no ground inside the hull and no end on land. Move it half a metre further out if needed.
- Leave the boats at (-116, -128) and (-160, -262), which are about 5 m up the bank.

### D. L13 and L14: plants that came after 1511

- **Chilli** reached Melaka with the Portuguese ([National Library Singapore](https://biblioasia.nlb.gov.sg/all-sections/vol-17-issue-2-jul-sep-2021-straits-born-cuisine)). Black pepper was in the region long before ([PROSEA](https://prosea.prota4u.org/view.aspx?id=591)). Use "Black pepper, prawn paste, patience. Pound all three." and "Lada hitam, belacan, sabar. Tumbuk ketiga-tiganya."
- **Frangipani** is Mexican and not native here ([JSTOR Daily](https://daily.jstor.org/plant-of-the-month-frangipani)). The tanjung tree is native to Malaya ([Kew](https://powo.science.kew.org/taxon/787918-1)), and its flowers open at dusk and drop the next morning ([NParks](https://www.nparks.gov.sg/florafaunaweb/flora/3/0/3030)), which suits a man who sweeps them up. Use "The tanjung tree drops its flowers, and I sweep them up. Tomorrow it drops some more." and "Pokok tanjung menggugurkan bunga, saya menyapunya. Esok gugur lagi."
- Change the line in `townsfolk.js` or `jemaah.js` and its key in `words.js` together.

### E. L5: stealing in Upeh · for the Claude coder

This answers the comparison asked for above. I moved him by script, stole from Cik Bunga and sold to Wak Long, five times in a row.

| Case | Guards | Trust | What happened |
| --- | --- | --- | --- |
| Upeh, trust 0 | 202 m away | stays 0 | 7 pitis earned, no wanted marks |
| Upeh, trust 2 | 199 m away | 2, then 1, then 0, then stays 0 | 7 pitis earned, no wanted marks |
| Kampung, trust 0 or 2 | 4 to 8 m away | not changed by the theft | two wanted marks at once, and caught within 5 seconds |

- **What the player sees in Upeh:** the seller shouts "Thief!" and then refuses to sell to him for three minutes. She can still be robbed. Wak Long buys the goods and thanks him.
- **The kampung** cases came after the Upeh ones in the same game, so they were not first thefts. The first theft in a game asks for one mark only, in the code.
- **The tester's later level 2 did not come back** in ten thefts. Its cause is still unknown.
- **Other games:** in [Oblivion](https://en.uesp.net/wiki/Oblivion:Crime) and [Skyrim](https://en.uesp.net/wiki/Skyrim:Crime) ordinary merchants do not buy stolen goods. In [Kingdom Come](https://kingdomcomedeliverance.wiki.gg/wiki/Reputation) a theft lowers his name with that person and then with the whole village.
- **Melaka's own law:** for stealing fruit by day, the Undang-Undang Melaka sets a fine of 10 emas and has the thief led around with the stolen goods hung from his neck ([paper quoting the text](http://repository.polnep.ac.id/xmlui/bitstream/handle/123456789/126/Baidillah%20eksos%20juli%202011.pdf?sequence=1)).
- **Recommendation, the shout rule:** when a robbed seller shouts "Thief!", the seller and everyone within 15 m of the seller remember him.
  - For three minutes they buy nothing from him, because the shout names the man and not the fruit.
  - They never buy or accept that stolen item, even later.
  - People further away know nothing and deal with him as normal. He can still eat the item or throw it.
  - Keep the Sell and Share buttons. When he presses one, the person refuses in one line, in English and Malay, and he keeps the item. Without the button it would look like a bug.
- **Where:** set the marks in `steal()` in `hands.js`. Check them for Sell in `fish.js` and for Share in `cook.js`. Measure from the seller over `rakyat.people` as well as `folk.list`, which only holds townspeople near the player. Store `p.who`, not the name, because names change with the language.
- **Common sense, checked by the common sense engineer:**
  - Today he can steal Cik Bunga's mango, share it with her, and she says "For me? Thank you!". Four of them took trust from 0 to 1.6. Refusing the gift stops that.
  - Today Wak Long pays him for a coconut stolen from Wak Long. The robbed seller must count too.
  - If the seller is not there, nobody shouts, so nobody knows.
  - Fruit he bought or picked carries no mark. Those who heard still refuse it for the three minutes, and then it sells as before.
  - Putting the item down, or saving and loading, must not clear its mark. `save.js` keeps only the kind of item in his hand. Save the mark with it, and let old saves without one load. The three minutes need not be saved.
  - Wak Long is the only person who buys fruit today, so stolen fruit from Upeh can only be eaten, or given to someone who did not hear.
- **Accept when:** a test covers selling and sharing to the robbed seller, to someone who heard and to someone who did not, and the mark after a save.
- **Drawback:** stealing food to eat stays free when no guard is near, and a stolen gift to a stranger still earns trust.
- **Not now, a secret buyer:** Si Kitol could buy stolen goods after dark by the garden fence at (-19.8, -43), never with a guard close by. He stands in the open by day with guards walking past, so a sale there makes no sense. It also fails on motive: he owes a kati of gold, so a mango worth one pitis is no help to him. Wait until there is loot worth hiding. I found no source for a black market in Melaka itself, though its laws punish selling or hiding a stolen boat.
- **Later, only if the owner wants more:** use the old sentence as the scene when guards catch him with stolen fruit.

**E, second round · for the Claude coder.** From the cheat test in INBOX.md (cabbaaa). The numbers are the tester's findings.

- **2, wrong person blamed:** remember who held the keris at the theft (`world.holder`). The three minutes and the robbed seller's anger apply only to that person, and nobody tells the robbed seller that they heard her own shout. An item stays stolen whoever carries it.
- **3, free trust:** an item with a `heard` mark earns no trust from anyone. A stranger still takes it and says thank you, because they do not know.
- **5, her own goods:** the robbed seller takes her own item back when he shares it. She gives no thanks and no trust, and stays angry. English: "Give me that. And don’t come back today." Malay: "Bagi balik. Jangan datang lagi hari ini." She still never pays for it.
- **6, kampung and jetty sellers:** they stay cross after a theft too, as the town sellers do. Drop `if (p.town)` in `hands.js`, and check that Mak Som and Mak Dara refuse to sell for the three minutes.
- **Left alone on purpose:** 1, Hang Wan is not chased, because he is a guard himself, and after fix 3 he gains nothing. 4, selling Minah's fruit 80 m away earns 1 piti each, and it makes sense that Wak Long did not hear.
- **Accept when:** a test covers each of the four, and a scripted run shows that giving stolen fruit to Cik Melor leaves trust where it was.

### F. The horse race becomes the groom's job · for the Claude coder, when the owner says build

- **Problem:** he takes the Sultan's horse without asking, races it against his own time, and the guards chase him for doing a task on his list (bug 19). The owner asked if horse racing existed then.
- **History:** horses were in Melaka, for royals. In the Malay Annals Sultan Mansur Shah's own horse falls into a cesspit and Hang Tuah gets it out ([text](https://www.sabrizain.org/malaya/library/sulatus.pdf)). I found no horse racing there. It came to Malaya in colonial times ([Universiti Malaya article](http://jurnal.dbp.my/index.php/Melayu/article/view/4508)), first in Singapore in 1843 ([SOSCILI](https://soscili.my/sanggup-mohon-cuti-sakit-ini-sejarah-aktiviti-lumba-kuda-di-tanah-melayu)). Javanese nobles fought with spears on horseback, which is not a race. I found no title for a royal groom, so this man and his name are invented.
- **Player experience:** a groom, Pak Alang, stands by the horse in the kampung in the daytime. "He needs a run, and my knee won't carry me. Once round Bunga Raya and back to me." The player says yes, rides the same loop with the same arrow, circles and best time, and brings the horse back. Pak Alang pays 4 pitis, like the other land jobs, once a day. After a faster round he says "Faster than last time. Don't tell the Sultan."
- **The code today:** the horse's home is (-8.6, -32.2) in `ride.js`. The guards are told once, when he gets on (`world.blame` in `ride.js`). The loop in `race.js` is about 630 m and starts at (-60, -78), some 70 m from the horse. Two guards walk within a few metres of the horse.
- **Scope** (fixed after the common sense check, ad5fc42):
  1. **Pak Alang**, made the way `kitol.js` makes Kitol, at about (-6.3, -32.2), which is free. Keep him off the guard's path along z = -34 and off (-7.6, -31.4). He works from 7:00 to 19:00, and comes and goes only when nobody is looking.
  2. **Leave to ride** belongs to the person who asked, by `world.holder`. Getting on does not call the guards while that person has it, and he can whistle for the horse freely.
  3. **While he has leave, the guards judge what he really did.** Today `ridden` in `wanted.js` turns every complaint into "That is not your horse. Get down!". With leave, use the normal lines for a throw, a theft or a shove.
  4. **Straying:** leave and pay end more than 60 m from the loop, not counting the way between the loop and the horse's home, which is 69 m. He thinks "This isn't the way. They'll think I stole him." Nobody chases him at that moment, because nobody has seen it. The guards react the next time he gets on, as they do today. Hang Wan only loses the pay and does not get that line, because the guards never chase him.
  5. **Giving the horse back:** he gets down within 5 m of Pak Alang, then the button says "Give the horse back". That ends the leave, and pays if the round is done and today is not paid yet.
  6. **The round** can only be started with leave. The ship race does not change.
  7. **The arrow** for the daily task points to Pak Alang, then to the start, then along the loop, then back to Pak Alang. The line in the list says he is there from morning until evening, because a new game starts at 19:00.
  8. **Save** who has leave, whether the round is done, and the day he was last paid.
  9. **Words:** no "race" for the horse, in English or Malay. "Start the round", "Stop the round", "Bunga Raya round", and "Take the Sultan's horse for a run" in the daily list. Keep the ids `horse` in `race.js` and `today.js`, so saved best times and lists still load.
- **Common sense:**
  - **How do the guards know?** Pak Alang calls it out as he gets on: "He has my leave!" A guard was within 8 m of the horse 91% of the time the engineer watched.
  - **Why is the Sultan's horse in the kampung?** Nothing explains it today. Pak Alang can: "The grass is better down here than behind the palace."
  - **Why trust him?** Not while guards are after him: "Not with the guards behind you." Not in the three minutes after Mak Som shouted "Thief!" 4.5 m away: "Not to you. I heard what she shouted." Use the mark from brief E.
  - **He takes the horse or whistles for it without asking:** Pak Alang shouts "Hey! He's not yours to call!" if he is there and the horse is at home. The guards still react only when he gets on, as today. Whistling alone must never start a chase, because it is how players get around.
  - **The horse is not there:** "Where is he? Bring him back first."
  - **He gets off halfway:** the round stops, and the leave stays. He can start again or bring the horse back.
  - **Night falls while he is out:** Pak Alang waits until the horse is back.
  - **He never comes back:** the leave stays, and there is no pay and no new round until he gives the horse back.
  - **An old save** has no leave, and loads as before.
  - **Money:** one payment a day, so nobody rides for money all day.
- **Drawback:** one more person near the horse for a phone to draw, and the round is closed at night.
- **Out of scope:** riding for other reasons, the elephant, the ship race and its history.
- **Accept when:** tests cover leave while getting on, a throw while riding with leave, straying, another person holding the keris, giving the horse back, once-a-day pay, a save after the round but before the pay, and an old save. A scripted round from Pak Alang and back brings no wanted marks. A picture shows him beside the horse in English and Malay.

### G. Round one · opening proposal for the owner and Keris story talk

**Decision pending.** Can Taufik follow a family name from 2026 to 1511 and ask why Tok kept it? The proposed mystery is what Tok knew about Damak. Leave Damak’s fate and the ending to STORY.md. No story code is approved here.

**Opening playthrough, 7105506.** I ran 900 seconds of simulated play from a fresh 2026 study in software Chromium. I used the phone graphics profile at a 960 × 540 viewport, scripted keyboard input, camera turns and the menu controls. I followed task targets on foot and steered the boat. Movement used game controls throughout. The test harness skipped the title menu, normal hints and most render frames. Timings include simulation steps during menu input and omit real reading time. This is an informed walkthrough, not a blind usability study. Pictures are canvas captures without the HTML prompts.

- 0:08–0:48. Walking straight to the desk offered the cloth. I could unwrap, pick up and draw without reading the phone. A four-second hold fell short. A second, longer hold took me through. I saw Mak Dara’s speech bubble and saw Damak’s name, but had no reason to investigate it yet.
- 1:09. The list put fishing and rowing 2 m away and Pak Damar 66 m away. I caught a fish first. Taufik’s memory of fishing with his father gave this ordinary action a personal connection. Preserve that detour.
- 2:00–3:18. The arrow pointed through obstacles by the house. I detoured and jumped, picked Arm throw and won. Pak Damar praised my footwork and I learned the move. The lesson resolved itself without another question. Add the clue after that exchange and give a landmark as well as an arrow.
- 4:14–8:37. Rowing completed the three tasks. I raised the sail, turned back towards land, went ashore in Upeh and spoke to Raju. The list had expanded. The market triggered a thought about Jonker Street.
- 10:35. I helped Mak Rokiah pound rice in Bunga Raya. Taufik contrasted his keyboard hands with Damak’s muscle memory. This is the model for the extra thought on arrival. Let a present-day memory change how the player understands the place.
- 13:19. Back at the kampung, the marked sepak raga destination was empty at about 01:17 game time. The list still suggested joining the boys. Reported separately.
- 13:50–15:00. After checking the house location in the test fixture, I crawled under the house, pushed up the board and took the keris back to 2026. I put it down and read Mak’s original three messages. The final canvas view was obstructed looking down at the phone. The text was in the separate chat overlay. An unfamiliar player may never find the way back. Give the completed lesson a short optional reminder about the keris in the kampung house, without replacing a chosen task.

**Finding.** The fishing memory, silat lesson and work already reward curiosity. None of them gave me a reason to ask what happens to Damak. The best place to pose that question is on arrival, before the player heads off on a long detour.

**History and its limits.** In [The Commentaries of the Great Afonso Dalboquerque, vol. III, translated by Walter de Gray Birch (1880)](https://archive.org/details/commentariesgre02unkngoog), chapters XIV–XV, pp. 60–65, the ruler of Pasai advises a man to warn Melaka. The Portuguese intercept him and he dies. Do not have him deliver the warning. On p. 65, people captured aboard a junk leaving Melaka say the king already knows the fleet is coming. On p. 66 the fleet arrives and the king asks whether it comes for peace or war. This is a Portuguese account. It cannot tell us what an ordinary teacher knew. A sailor bringing a rumour to the jetty is a fictional link, plausible given the shipping described on p. 65.

The volume’s chronology dates the St James attack to 25 July 1511 and fort building to August. Its introduction describes fire during the first attack. The appended description by Pedro Barreto de Resende dates conquest and foundation to 15 August. The [campaign overview](https://en.wikipedia.org/wiki/Capture_of_Malacca_(1511)#Conquest) describes taking full control starting on 24 August, citing Castanheda, book III, ch. 56. These are different milestones. Keep Monday 24 August 2026 on the phone, let the title say Melaka, 1511, and give the player no exact anniversary or ticking siege clock.

**Five proposed moments**

1. On the first approach to the desk, show Mak’s existing message about the yellow cloth and Tok’s wish. One quiet vibration with visible text. Reading it manually cancels the preview. If the player goes straight to the keris, let the interaction proceed and keep the message available.
2. After Mak Dara calls him Damak, let Taufik connect the name to the family line. “Damak. My ancestor. The Portuguese take Melaka this year. What happens to him?” Give the two thoughts separate reading time. Keep the question even if the player missed the photos or phone.
3. Mak Dara says “Pak Damar asked for you. He’s at the training ground.” Only call across the jetty if he is still within earshot. Otherwise use the list. Mark the existing sparring task once if nothing else is marked. Keep fishing and rowing available. Make the similar names clear with “Damak” in the player thought and “Pak Damar · silat teacher” on the destination.
4. After the first completed bout, win or lose, let the teacher speak once the result and any new move have cleared. “A sailor at the jetty says a Portuguese fleet is coming. If they land, I want you ready.” Then “That keris. Your father carried it the last time I saw him.” The second sentence is proposed fiction for the story session. It offers a clue even on a loss and promises no unbuilt rematch reward.
5. On the next return through the kampung keris after the clue, Mak’s new message appears once in Tok’s study. “I found Tok’s notebook. He wrote ‘Damak’ inside the cover. Does that name mean anything to you?” Leave it readable on the phone. Mak found a written name independently. She has no knowledge of the time travel.

**Common sense and checks**

- A player can fish, row, ignore the phone, sleep or go home first. Preserve their chosen mark and leave the invitation on the list. An early return shows the original thread. No notebook until the clue.
- Talking to Pak Damar is different from finishing a lesson. If he was already met, skip the summons when appropriate. If he was beaten before Mak Dara speaks, suppress the invitation and do not make him spar again.
- Use the completed spar event. A victory calls it in lesson.js and a genuine defeat in moves.js. Walking away or changing mode also calls finish(false) in fight.js and earns no clue. Queue dialogue across interruptions, with no disembodied speech on leaving, during a chase, on a menu or in another era. Resume at the teacher on return. Do not let another keris holder receive a line addressed to Damak.
- Persist which moments have been read or are pending. Repeated bouts, days, saves and reloads must never duplicate or lose the message. Start only on a new game. Older saves retain their tasks, marks and phone thread.
- Test a direct path and a fishing detour in both languages. Check on a small screen with sound off. At 15 minutes ask an unbriefed player who they are, what they want to learn and what danger they expect. A scripted run cannot answer for them.

---

# How similar games guide players

31 December 2026. Research and suggestions only. Nothing here is approved or built.

**Short answer:** give a new player three small things to do within a minute of arriving, mark only the one they pick, and remind them of it when they come back. Let people and places point to the rest.

**How this was done.** Eight games, from articles, talks, reviews and player threads. Many were read as search extracts, not in full, and nobody played the games for this. The "My view" and "Suggestions" parts are opinion. Player threads show that a complaint exists, not how common it is. Keris was checked in its code and in pictures of the jetty, kampung, Upeh and the ship. No new player was watched.

## What the games do

**Sailwind** (sailing and cargo, mostly one developer, no quest markers)
- **Start:** a small boat, a scroll that explains sailing and an [office with a blue flag](https://steamcommunity.com/sharedfiles/filedetails?id=2643208790) that lists cargo jobs.
- **What next:** each job gives a destination. The map [does not show where you are](https://www.gamedeveloper.com/design/adventures-in-emergent-storytelling-from-sailwind-s-realistic-take-on-sailing).
- **Complaints:** in that interview the developer reports many complaints about the steep start and a fairly high refund rate. A player asked for [help that can be switched on and off](https://steamcommunity.com/app/1764530/discussions/0/596262646468066501).

**Outer Wilds** (exploration, no quest markers)
- **Start:** a village, launch codes, then free flight.
- **What next:** in a bad 2018 playtest, most players wandered the village and did not know what to do. The team added a [log of clues](https://www.vg247.com/from-student-project-to-backpacking-in-space-the-story-behind-the-mystery-sci-fi-outer-wilds) that hints where to go.
- **Coming back:** the log [fills itself in](https://www.eurogamer.net/outer-wilds-absolutely-nails-this-one-thing-about-exploration), so nothing has to be remembered.
- **Complaints:** some still [gave up within an hour](https://steamcommunity.com/app/753640/discussions/0/2518023667592336699).

**Zelda: Breath of the Wild** (open world, few markers)
- **Start:** a [view over the land, an old man and one marked place](https://www.avclub.com/pt-1-breath-of-the-wild-is-the-most-alive-zelda-has-fe-1798190560), inside a [closed starting area](https://www.theguardian.com/technology/2017/may/30/the-legend-of-zelda-breath-of-the-wild-nintendo-game-design-open-world-player-explore).
- **What next:** testers disliked being [led from tower to tower](https://www.eurogamer.net/zelda-breath-of-the-wild-development-secrets-revealed). Nintendo then placed useful things that can be [seen from far away](https://jp.ign.com/cedec-2017/16928/botw) (in Japanese).
- **Complaints:** it can feel [disorienting at first](https://www.theverge.com/2017/3/2/14787082/the-legend-of-zelda-breath-of-the-wild-review).

**Sea of Thieves** (sailing, treasure)
- **Start:** at launch it explained almost nothing. Polygon called the [first ten minutes "confusing as hell"](https://www.polygon.com/2018/3/20/17143212/sea-of-thieves-no-tutorial). It later gained a [15-minute starter island](http://www.shacknews.com/article/115766/maiden-voyage-campaign-guide-sea-of-thieves).
- **What next, and coming back:** one [table on the ship](https://www.seaofthieves.com/pirate-academy/guide/voyages-and-quest-items) holds every voyage, so there is one place to look.

**Stardew Valley** (daily life, one developer)
- **Start:** a few [quests are given at once](https://stardewvalleywiki.com/Quests) to teach the game, such as meeting the villagers.
- **What next:** from the second day, a board may offer one small request, with two days to do it and no penalty for failing. For the long run, [bundles](https://www.pixelatedplaygrounds.com/sidequests/game-design-perspective-stardew-valley) give direction, and finished rooms open new things.
- **Coming back:** the journal keeps quests and their progress. Story quests never expire.
- **Complaints:** a [summary of Steam reviews](https://anon-dsc.com/steam-game-413150) (in Japanese) includes a new player who wanted to be shown a path.

**Ghost of Tsushima** (historical, open world)
- **Start:** a [mostly fixed opening](https://arstechnica.com/gaming/2020/07/ghost-of-tsushima-review-an-open-world-haiku-of-honor-stealth-and-revenge), then two goals to choose from.
- **What next:** the wind blows towards the picked goal. A waypoint and a line on the ground had felt like being [led by the nose](https://gamesbeat.com/how-a-gaijin-studio-made-the-beautiful-unrealism-of-ghost-of-tsushima).
- **Complaints:** guide birds that [come too often](https://steamcommunity.com/app/2215430/discussions/0/4330852522338717573?ctp=2), and [repeated filler](https://www.vg247.com/ghost-of-tsushima-review).

**Assassin's Creed Odyssey** (historical, sailing)
- **Start:** the player [chooses](https://www.eurogamer.net/exploring-assassins-creed-odysseys-botw-style-exploration-mode) between exact markers and directions in words.
- **What next:** a clue such as "south of this island" [stays on screen](https://www.pcgamer.com/assassins-creed-odysseys-exploration-mode-kills-quest-markers-and-its-about-damn-time). PC Gamer's writer loved working out the way.
- **Complaints:** a [huge map of question marks](https://gamefaqs.gamespot.com/boards/240205-assassins-creed-odyssey/77499911?page=1) that often lead to the same kind of camp.

**Sid Meier's Pirates!** (sailing, trade, no fixed path)
- **Start:** a short backstory, then the [first port](https://arstechnica.com/gaming/2004/12/pirates) and freedom.
- **What next:** the governor, barmaid and strangers in each port give hints and jobs. One [Fame score](https://scientificgamer.com/in-praise-of-pirates) adds up many kinds of success.
- **Complaints:** newcomers may not know [what to try first](https://armchairgeneral.com/sid-meiers-pirates-strategy.htm), and the main quests repeat.

Only three games have a "Coming back" line. I found no good source on it for the other five.

**On daily tasks:** a [2022 study](https://dl.acm.org/doi/10.1145/3549489) found that players see daily rewards as motivating, but also as a chore or a cause of fear of missing out. Only its summary was read.

## My view

- Freedom is rarely the problem. The first ten minutes are. Sea of Thieves and Outer Wilds both added guidance after players got lost.
- Too many markers fail as well. One marker that the player chose is safe.
- Keris has a gap here. A new game starts at 19:00 and a day lasts 48 minutes, so the first morning is about 20 minutes away unless he sleeps. If tasks come only in the morning, a new player gets none when they need them most.

## Suggestions, best first

**1. Three first tasks on arrival. Small. Improves the task list. Do this first.**
- **Player sees:** soon after reaching the jetty, three easy tasks close by: catch a fish at the jetty, spar with Pak Damar in the kampung, ride the horse to Upeh. They pick one. Normal daily tasks follow.
- **From:** Stardew Valley and the Sea of Thieves starter island.
- **Fits because:** the only suggestion now is "Pick up the stone", and the paid land jobs are far from the jetty.
- **Uses:** the new task list, the fishing spot, Pak Damar's lessons and the horse.
- **Risk:** all three must work in the evening. Too much text at once would crowd a phone.

**2. "Where was I?" on Continue. Small. Improves the task list.**
- **Player sees:** after Continue, one line for a few seconds with the picked task, its place and the distance. With no task picked, it offers today's three.
- **From:** the Outer Wilds log and the Stardew journal.
- **Fits because:** phone and Deck players often stop in the middle of something.
- **Uses:** the save and the arrow with metres from thief chases.
- **Risk:** low. Keep it short in Malay with Larger text.

**3. Ask a seller for news. Medium. Separate, but it can feed the list.**
- **Player sees:** named sellers in Upeh, who offer nothing now, get one button: "Any news?" They give one true tip about something not yet tried, such as the wreck, a shortcut or a race. The player can add it to the list.
- **From:** the taverns in Pirates!
- **Fits because:** it shows hidden activities without filling the map, and gives land more life.
- **Uses:** the sellers, speech bubbles and the record of what he has done.
- **Risk:** tips must be true and not repeat. More Malay lines need checking.

**4. A sign you can see from far away. Medium. Improves the task list.**
- **Player sees:** a thin column of smoke or a tall flag over the picked place, only while that task is picked. The task also says the way in words, such as "Upeh, over the bridge".
- **From:** Breath of the Wild and Odyssey.
- **Fits because:** the player can watch Melaka instead of the map. Do not copy Ghost's guiding wind: wind drives the ships here, so it would mislead.
- **Uses:** the map places, and possibly the existing smoke effects.
- **Risk:** smoke is hard to see at night or in mist, and must be measured on a phone and the Deck. A flag costs less.

**5. A name in Melaka. Medium to large. Separate.**
- **Player sees:** one page with a few deeds each for the jetty, Upeh, Hilir and the sea. Finishing a place changes something there: people greet him by name, prices improve or a new item is sold. The page also shows how far people trust him.
- **From:** Stardew's bundles and the Fame score in Pirates!
- **Fits because:** daily tasks answer "what now?", and this answers "what for?" without a story. It also shows trust, which is hidden today.
- **Uses:** trust, the save, trade and Devi's shop.
- **Risk:** it can turn into a checklist. Keep it to about four deeds per place, and build it after the daily list has been played.

All five are single choices with short text, so they should suit touch, controller and keyboard, in English and Malay. None has been tested on a device.

## Do not copy

- Streaks, penalties for a missed day, or tasks that expire while he is doing them.
- A map full of icons.
- Guides that keep interrupting, like Ghost's birds.

---

# Loading screen and main menu

1 January 2027. Asked for by the owner. A design to build, not built yet.

**Short answer:** stop using a menu on a dark page. Show one picture from the game: the keris wrapped in yellow cloth on Tok's desk, with rain on the window and Kuala Lumpur behind it. The loading screen, the title and the start of play are all that same picture, so nothing ever cuts to black.

**How this was done.** Articles, reviews, a studio artist's own notes and two university papers, mostly read as extracts. Nobody played these games for this. Our screens were opened in software Chromium at 1280 × 800 and on an 844 × 390 phone page. The new design was mocked up with the game's own 3D room.

## What big games do

| Game | On screen | What it teaches us |
| --- | --- | --- |
| **Ghost of Tsushima** | [A sword standing in a field](https://gamerant.com/ghost-of-tsushima-main-menu-screen), with [moving wind and storm sound](https://gamingbolt.com/ghost-of-tsushimas-dynamic-title-screen-revealed). It [changes with progress](https://twistedvoxel.com/ghost-of-tsushima-title-screen-secret). | One object can stand for the whole game. |
| **Ghost of Yotei** | Same idea. The title [shows the state of your save](https://phillipjenne.artstation.com/projects/P6WyOL), partly because players had overwritten saves. | The picture can say which game you continue. |
| **God of War (2018)** | Kratos at a tree, a quiet screen and [only two options](https://www.aanandportfolio.com/post/a-look-at-the-elements-of-god-of-war-2018). New Game [flows straight into play](https://www.washingtonpost.com/video-games/interactive/2021/best-video-game-title-screens) with no cut. | The title is the first shot of the game. |
| **Red Dead Redemption 2** | [Old-style photographs](https://oulurepo.oulu.fi/server/api/core/bitstreams/82f80f79-24d9-44ab-a6a7-3bc64af5e372/content) with slow music while loading, and a [small turning revolver cylinder](https://openaccess.uoc.edu/server/api/core/bitstreams/2839960d-9caf-4b6e-a1a4-3e79d755f012/content) for progress. | Loading sets the mood. That paper also faults it for having no settings before play. |
| **The Last of Us** | [A window, moving curtains and wind](https://www.popmatters.com/182374-a-good-menu-sets-the-mood-part-5-2495654564.html). | A quiet room can beat an action scene. Closest to our desk. |
| **Elden Ring** | Dark and very plain, with [four options](https://medium.com/@haajmuskid/redesigning-elden-rings-ui-a-ux-case-study-a5bd8fb4ba47): Continue, Load, New, System. | Few words look confident. That designer found the selected line hard to see. |
| **Assassin's Creed** | Odyssey added [Continue as its own button](https://www.ramblingaboutgames.com/blog/assassins-creed-origins-vs-odyssey-ui-comparison). Shadows opens in a hub, and [one reviewer](https://www.accesstheanimus.com/ACShadows_review.html) missed having a real title screen. | Do not put a launcher before the game. |
| **GTA 6** | Loading screens appear [at start-up and when loading a save](https://beebom.com/gta-6-loading-screens), not between missions. | One good loading screen is enough. |

**The pattern (my view):** one strong picture from the game's world, slow movement, real sound, a large plain title, two to four choices, and no cut into play.

**What makes ours look small:** a black page while loading, a title in a system font, the back of Taufik's head behind the menu, a dark layer over the whole scene, a solid orange button, and 18 settings in one long list.

## Our pages: keep, merge or drop

| Page | Verdict |
| --- | --- |
| Loading | **Merge** into the title: same picture, same place for the name |
| Title | **Keep**, with Continue, New game, Settings, and Quit in the app only |
| Pause | **Keep**: Back to the game, Today's list, Body, Settings, Save and quit |
| Settings | **Keep**, in five tabs: Game, Controls, Sound, Screen, About |
| Controls | **Merge** into the Controls tab |
| Change keys | **Merge** into the Controls tab, as a second level |
| Credits | **Merge** into the About tab |
| Older game: the market | **Move** to the About tab. It should not sit on the front page |
| Install the game | **Move** to the About tab, and keep it on the phone page |
| New game check | **Keep**, as a small question in place, only when a save exists |
| Body | **Keep**, in Pause only |
| Phone start page | **Merge** into the title. One tap is still needed for full screen and sound |
| Turn your phone | **Keep**, with the same picture behind it |

That leaves three main screens: Title, Pause and Settings.

**Where the settings go:** *Game* has language, hints, full day, view in 2026 and losing fitness. *Controls* has the controls list, change keys, look speed, invert look, buttons to hold and vibration. *Sound* has sound, background sound and captions. *Screen* has text size, camera shake, graphics, picture and full screen. *About* has credits, the market and install.

## The design to build

**Picture, new game.** Tok's desk at night. Camera in the room at (0.95, 1.20, -0.35), looking at (-0.42, 1.06, -1.90), 40° field of view. On a phone held sideways, look at (-0.62, 1.00, -1.90) with 31°. Heights are above the study floor (`Y` in `now.js`). This shows the whole wrapped keris, Tok's glasses, the phone and a lit tower in the rain, with a dark wall behind the menu. Hide the plastic chair and keep Taufik out of the shot.

**Picture, saved game.** The place where he saved, at that hour, with him on the right third of the screen and the menu on the left. Under Continue, in small text, show the place and time, such as "Upeh, morning". This one was not mocked up.

**Layout.** Name and menu on the left, 7.5% from the edge, with the name 24% down. The right 60% stays clear. Use a dark fade only on the left and along the bottom edge.

**Fonts.** [Marcellus](https://fonts.google.com/specimen/Marcellus/license?hl=en&gl=us&preview.script=Latn) for the name and headings, and Source Sans 3 for everything else. Both are under the SIL Open Font License, which [allows bundling in a game that is sold](https://openfontlicense.org/ofl-faq) as long as the licence text goes with them. The two files are about 14 KB and 16 KB. Put them in the game, not on a font server, so it works offline. Add both to `jetty/RIGHTS.md` and Credits. Jawi pages keep their own font.

**Sizes at 1280 × 800.** Name 104 px with wide spacing, line under it 19 px, options 21 px, small text 16 px. On a phone: 54, 14, 17 and 13 px. Valve asks for letters [at least 9 px high, ideally 12](https://partner.steamgames.com/doc/steamdeck/compat), at 1280 × 800.

**Colours.** Cream `#f4e6c8`, gold `#ffd79a`, soft gold `#e0b878`, near-black `#0b0f12`. The chosen option gets a 3 px gold line on its left, a faint gold fade and brighter text, not a solid orange block. With more contrast switched on, use a solid dark panel.

**What moves.** Rain on the window, the lamp's faint flicker, and a camera drift of about 2 cm over 20 seconds. Nothing else.

**Timing**
1. At once: a still picture of the same view (one JPEG per view, aim for under 120 KB), the name, a 3 px gold line along the bottom edge, and "Getting Melaka ready".
2. When ready: the still fades into the live room over 0.6 seconds. The line fades out, and the options appear one after another, 0.08 seconds apart.
3. New game: the menu fades in 0.4 seconds. The camera moves back from the desk to its normal place behind Taufik in 2.2 seconds, and he can move.
4. Continue: the same fade, then 1.2 seconds to the normal camera.
5. A button press skips any of these. With reduced motion, use a plain 0.3-second fade.

There is no "Press any button" page. It adds a step and we do not need one.

**Sound.** Rain on the roof and the fan, from the sounds the game already has. Browsers block sound until the first press, so start it then. There is no music yet, and this design does not depend on any.

**Phone:** one tap on the picture starts full screen, sound and loading. Options are at least 44 px high. **Deck:** up, down, A and B work everywhere, and the first option is already chosen. Bumpers change the settings tab. **PC:** arrows, Enter, Esc and mouse.

## Risks

- **Keep the Twin Towers out of this picture.** `jetty/RIGHTS.md` says to leave them out of the logo and the Steam pictures, and a title screen ends up in screenshots. They do not show from the camera above at either size tested. Check very wide screens too.
- The still and the live room must line up exactly, or the fade will jump. Make the still with the game's own camera at each screen shape, and crop from the right.
- For a saved game, the 2026 house loads after start-up, so do not use the desk picture there.
- Loading time was not measured on a real device.

---

# Exercise: effort, rest and daily limits

1 January 2027. Asked for by the owner. A rule set to build, not built yet.

**Short answer:** lifting should cost stamina, need good timing and need rest. Three good sets a day count, then he stops by himself. Resting well must beat pressing fast.

**What is wrong now** (`workout.js`, `fit.js`): a lift costs nothing, a finished set can start again at once, and holding the button does all the work. Each extra set in a day gives less, but the player is never told. By the game's own formula, a new player gains 1.2 Strength from one set, 2.4 from three and 3.3 from forty.

## How others do it

- **GTA San Andreas:** a [hard daily limit](http://gta.wiki/w/Gyms_in_GTA_San_Andreas) of 20% muscle or stamina. After that he cannot train until the next day.
- **GTA 6:** three exercises make [a full workout, with about a third of a level a day](https://www.polygon.com/gta-6-fitness-app-gym-health-focus-stamina). More does not count. A [lift is held and then lowered with control](https://gta.wiki/w/Gyms_in_GTA_VI), he struggles late in a set, and cardio means keeping a marker inside a band. Missing days loses progress.
- **The Sims 4:** a tired Sim [stops alone](https://www.ign.com/wikis/the-sims-4/Fitness). Pushing on risks hours of soreness. Fitter Sims last longer.
- **Project Zomboid:** exercise runs on endurance, and [sitting down brings it back five times faster](https://nettoge.com/project-zomboid-strength-fitness) than standing (in Japanese).
- **Persona 5:** a visit [pays once](https://www.vg247.com/persona-5-gym-guide-using-the-protein-lovers-gym-how-to-gain-sp-and-hp), and a protein shake makes it pay more.

## What real training says

- The 2026 ACSM guidelines suggest [2 to 3 sets per exercise](https://acsm.org/resistance-training-guidelines-update-2026?ki-cf-botcl=1) for strength. Older advice was [2 to 3 minutes of rest](https://journals.lww.com/acsm-msse/fulltext/2026/04000/american_college_of_sports_medicine_position.21.aspx) between sets.
- Short rest means fewer lifts. In one small study of trained men, bench press fell from [8.4 to 4.2 lifts by the third set](https://pmc.ncbi.nlm.nih.gov/articles/PMC3763284) with one minute of rest, and from 8.3 to 5.9 with three minutes.
- WHO advises [strength work on two or more days a week](https://iris.who.int/server/api/core/bitstreams/f3885485-e7eb-4504-8026-edd9bb53a6ee/content).

A game day here is 48 minutes, so time runs 30 times faster. Three real minutes of rest is 6 seconds.

## The rules to build

The numbers are starting points. Nobody has played them.

| Rule | Weights | Bike |
| --- | --- | --- |
| One set | 5 lifts | 20 turns |
| Stamina per lift or turn | 18% minus 0.08% for each point of Strength (about 17% at the start, 10% at 100) | 5% minus 0.025% for each point of Stamina (4.5% at the start, 2.5% at 100) |
| Skill | Hold to lift, let go in the gold band at the top | Hold to push, let go to coast, keep the needle in the band |
| Good | Full gain | Full gain |
| Missed | Half gain and half as much stamina again | No gain above the band, and double stamina |
| Sets that count in a day | 3 | 3, counted apart from weights |

1. **Getting tired shows.** Under 35% stamina, a lift slows from 1.2 to 1.7 seconds, his arms shake and he breathes hard.
2. **Empty means stop.** At 0% he puts the bar down. He can start again at 60%.
3. **Rest.** Stamina comes back at 5% a second standing, and 10% a second sitting or after a drink. That is about 20 seconds from empty to full, or 10 if he sits.
4. **Patience wins.** Starting at 60% gives about three lifts. Starting full gives five.
5. **Three sets, then done.** He says, "That's enough for today. The rest happens while I sleep." The button goes until tomorrow.
6. **Food.** The fish bonus stays: 1.5 times the Strength gain. Say so on screen.
7. **Less per set.** Lower a full set from 1.5 to 0.8. By the same formula, three sets every day takes him from 15 to about 17 on the first day, 26 after a week and 54 after a month of game days.

**On screen:** one stamina bar, one gold band and "Set 2 of 3". Show "Strength 16" only when a whole point is gained, not after every lift.

**Buttons:** one button on touch, controller and keys. With "Tap on, tap off", the first tap lifts and the second catches the band. Add a small buzz in the band when Vibration is on. The band is also shown by position, so it does not depend on colour.

**Watch out for**
- The stamina bar is hidden in 2026 (`body.now #energy` in `now.js`), so it must be shown there.
- Ordinary stamina refills in about 9 seconds. Use the slower rates above while he trains, or resting means nothing.
- Save the day's sets with his body, so that reloading does not reset them.
- If the player sets "Time stands still", a new day never comes. Count a trip to 1511 and back as a new day in that case.

---

# Kampung Baru on foot

1 January 2027. Asked for by the owner. A plan to build, not built yet.

**Short answer:** make one narrow lane and one food street, with Tok's house between the river side and the food. Build the lane first.

**How this was done.** Guides, news walks and university studies, mostly read as extracts. Nobody visited, and no map was traced. The layout below is invented. What stands in it is based on real things.

## What it is really like

- **Size and distance:** about [223 acres and seven small villages](https://ejournal.usm.my/km/article/download/km_vol35-supp1-2017_7/pdf/4309), mostly one and two storeys. The Twin Towers are [about 700 m away](https://rindumalaysia.com/en/articles/kampung-baru), across the Klang River and a highway.
- **Lanes:** [mostly one car wide](https://penang-traveltips.com/malaysia/kuala-lumpur/lorong-raja-muda-musa-5.htm), shaded, shared by motorbikes and people. Pavements are [narrow and broken up by storm drains](https://travelgasm.com/kuala-lumpur-malaysia/kampung-baru-new-village-night-market-jalan-raja-muda-musa-kuala-lumpur-malaysia.html) with loose covers.
- **Houses:** timber on posts, steep roofs, verandas and carved boards, often with [brick added underneath](https://where2go.com.my/kuala-lumpur/attractions/kampung-baru). A local guide counted [about twelve](https://rindumalaysia.com/en/articles/kampung-baru) of the old stilt houses left. Between them stand newer concrete houses and similar [1960s two-storey houses](https://theedgemalaysia.com/node/747225).
- **Yards:** most have gates or fences, [some have none](https://theedgemalaysia.com/node/747225). Mango, rambutan, starfruit, banana and lime, with herbs behind the house. [Chickens](https://www.malaysia-traveller.com/kampung-baru.html) scratch in the gardens.
- **Morning:** kuih stalls [open by 8](https://www.warisankl.my/story-worthy-moments/time-travel-in-kampung-baru), and breakfast is busiest [from 7 to 10](https://where2go.com.my/kuala-lumpur/attractions/kampung-baru).
- **Evening:** by [6.30 pm](https://www.warisankl.my/story-worthy-moments/time-travel-in-kampung-baru) the food places fill up. One nasi lemak shop was open [from 6 pm to 5 am](https://roamer.travel/learn/kuala-lumpur-kampung-baru-malay-village-under-the-towers) in 2016.

## The map, about 200 by 200 metres

Uses the game's own 2026 numbers: Tok's house is at 0, 0 and the gate opens towards z = 17. His window already looks out at the KL skyline, so the river side goes there (negative z).

```
 z -80   river wall · · · · 10 lookout · · · · ·
 z -40   back gardens, trees, fences
 z   0   9 open yard    1 TOK     8 silat ground
 z  20 ==3===================2================== lane, 4 m
 z  45    |                     5 surau  |
 z  62    |  4 black house       6 shops  |       side lanes, 3 m
 z  78 ===7 stalls ======================== food street, 9 m
 z 100   11 mosque (far corner, outside only)
        x -90      -45      0      45      90
```

| No. | Place | About where (x, z) | Why walk there | Real or invented |
| --- | --- | --- | --- | --- |
| 1 | Tok's house | 0, 0 | Home | Invented |
| 2 | Kuih corner stall | 35, 23 | Breakfast, gossip | Based on a [real corner stall](https://www.warisankl.my/story-worthy-moments/time-travel-in-kampung-baru) |
| 3 | Small blue house | -38, 23 | The oldest neighbour lives here | Based on [Master Mat's House, 1921](https://where2go.com.my/kuala-lumpur/attractions/kampung-baru) |
| 4 | Black house with a hipped roof | -22, 62 | A grand old house to look at | Based on [Rumah Limas](https://www.warisankl.my/story-worthy-moments/time-travel-in-kampung-baru), painted black |
| 5 | Small surau | 40, 45 | Quiet, trains Focus | Invented. [Five surau lots](https://repo.uum.edu.my/id/eprint/3179/1/S15.pdf) are recorded in the area |
| 6 | Sundry shop and laundromat | 45, 64 | Drinks, protein, shelter from rain | Invented. Both kinds [are found there](https://theedgemalaysia.com/node/747225) |
| 7 | Food stalls | -30 to 30, 78 | Nasi lemak, satay, grilled fish | Based on [Jalan Raja Muda Musa](https://where2go.com.my/kuala-lumpur/attractions/kampung-baru) |
| 8 | Silat ground | 75, 0 | Practise moves in 2026 | Invented. Children [practising silat and playing football](https://theculturetrip.com/asia/malaysia/kuala-lumpur/articles/explore-the-village-of-kampang-baru) are described there |
| 9 | Yard with no fence | -60, 0 | Chickens, fruit, a shortcut | Based on [the gateless yards](https://theedgemalaysia.com/node/747225) |
| 10 | River lookout and bridge foot | 20, -80 | The best view of the towers | Based on the [Saloma Link](https://rindumalaysia.com/en/articles/kampung-baru), opened in 2020 |
| 11 | Mosque | -85, 100 | A landmark to steer by | Based on [Masjid Jamek Kampung Baru](https://where2go.com.my/kuala-lumpur/attractions/kampung-baru) |

**Changed on purpose:** the real places are much further apart. The river, the food street and the mosque are pulled close together so that everything is a short walk.

**Edges without invisible walls:** the river wall, parked cars, closed gates, a road repair and the far side of the food street. The bridge can be shut, because the real one [closes from about 1 am to 5 am](https://where2go.com.my/kuala-lumpur/attractions/kampung-baru).

## Sound

| Time | What he hears | Source |
| --- | --- | --- |
| Morning | Chickens, neighbours greeting each other, motorbikes | [Chickens](https://www.malaysia-traveller.com/kampung-baru.html), [greetings](https://theedgemalaysia.com/node/747225) |
| Evening and night | Frying, plates, talk, idling motorbikes | My guess from the food street and its late hours |
| Prayer times | The call from the mosque, far away | My guess. Use a recording we have the rights to, or none. Never as a joke or an alarm |
| All day | Highway hum from the river side, rain on zinc | My guess from the place |

## Build it in this order

1. **The lane:** numbers 1, 2, 3, 5 and 9, with fences, drains, parked motorbikes and trees. About 130 metres end to end. Owner walks it.
2. **The food street:** numbers 4, 6 and 7, and the mosque far off.
3. **The river side:** numbers 8 and 10.

**Use what exists:** Tok's house and yard parts, the plants and trees, the hens from 1511, rain and wet ground, and the people from 1511 in modern clothes.

## Risks

- **Real homes.** The two famous houses are private. Copy the style, not the exact house, and do not use the real names.
- **Real shops.** Invent all shop names and signs.
- **The Twin Towers.** `jetty/RIGHTS.md` calls them low risk as part of the view. Keep them out of store pictures.
- **Speed.** The 2026 street will be heavier than one house and yard. Load it only when he opens the gate, and measure it on the Deck and a phone before the food street.
- **Ask someone who lives there** to look at pictures before release.
