# The first three missions

Written by the Claude lead for Codex to build. This page holds only what a player sees. It does not explain why things happen, and nobody should write a guess about it here, in notes, in names in the code or in commit messages. Ask nothing of the owner: they want to play this as a user.

The moments, history and checks in brief G of RESEARCH.md still hold. This page adds to them and wins where they differ. The whole thing should take about fifteen minutes. A new game starts at 19:00, which suits it.

## Rules for all three

- New games only. An old save keeps its tasks and sees none of this.
- One goal at a time on the task line, with the arrow. The player may ignore it and fish, row or wander. Nothing expires.
- Save each step once. Reloading never repeats or loses a step.
- Only Damak can play these steps. While someone else holds the keris, they wait.
- A chase, a fight or the lock-up pauses them. They go on afterwards.
- Short lines, English and Malay, readable with the sound off.

## 1. The yellow cloth

Moments 1 to 4 of brief G: Mak's message, "Damak. My ancestor.", the call from Mak Dara, the sparring and the sailor's rumour. Two changes:

- Keep the blade's line simple. When he lifts it, he thinks: "There's writing here. Jawi, I think. It's too rusted to read."
- After Pak Damar's news, he sends him home: "Go home and eat, Damak. You look like you've seen a ghost." The task becomes "Go home and eat", at the kampung house where he sleeps.

## 2. The first dinner

**Place:** inside the kampung house, in the evening, by lamplight. If he comes by day, the task says to come back at dusk, and he can rest until then as he can now.

1. A mat with two banana leaves of rice and fish, a water jug and a bowl. A young woman sits on the far side. Use an existing woman's model in colours nobody else wears.
2. He thinks: "Two leaves laid out. He doesn't live alone." Then: "I don't know her name. I can't ask."
3. Sit down and eat. Three small choices, each with two buttons and no timer:
   - **Where to sit:** the worn side of the mat, or the clean side. Worn is right.
   - **Before eating:** pour water over his hand, or reach straight for the rice. Water is right.
   - **How to eat:** with his right hand, or look around for a spoon. The hand is right.
4. Right: she looks down again. Wrong: she tilts her head and watches him, and he thinks something like "Wrong. Do what his hands want to do." Nothing fails. Count how many he got right and save the number for later missions.
5. At the end she says one line. All right: "You were quiet today." Otherwise: "You're strange tonight."
6. He finishes. Her leaf is still full. The camera may rest on it for a moment. He does not comment on it.
7. She is gone when he stands up and turns round. The task becomes "Sleep, or take up the keris".

**Keep to this:** nobody else ever mentions her, and no one else is in the room. If someone follows him in, or the player leaves halfway, she is simply not there, and dinner starts again next time. She cannot be fought, robbed, given things or spoken to outside this scene. She is not in the list of people.

## 3. Muddy feet

Starts the next time he wakes in Tok's study after the dinner, by the keris or by sleeping that first night.

1. He wakes standing in the study. Mud on the floor leads from the study door to the front door, which is open. Rain outside.
2. He thinks: "I left that door shut." At the prints: "Bare feet. Mine."
3. In the kitchen there is a pot of rice, still warm, and two plates on the table.
4. The phone buzzes, one message from Mak: "Why were you talking like that last night? You sounded like Tok."
5. When he has seen the prints, the plates and the message, in any order, he thinks: "I was in Damak's body. So who was in mine?"
6. Screen goes dark for two seconds. Title: "KERIS". Then play goes on freely in 2026, and the keris still works.

The mud, the plates and the message stay until he goes back to Melaka. The phone keeps the message.

## Common sense, for the builder to check before building

- **Sleeping:** today sleep keeps him in 1511. On this one night it may take him to 2026. Is that clear to a player who only wanted morning? If not, use the keris only.
- **The keris is on the table in the same room as the dinner.** He could take it before or during the meal. Before: the dinner waits. During: not offered.
- **Other people in the house:** checked in the code. If anyone else is inside, or guards are after him, the dinner waits.
- **Hunger:** eating here feeds him like a good meal.
- **Real customs:** eating by hand, washing first and plates on a mat are ordinary. Checked: in this period banana leaves usually served as plates ([Anthony Reid, Southeast Asia in the Age of Commerce](https://ebin.pub/southeast-asia-in-the-age-of-commerce-1450-1680-volume-one-the-lands-below-the-winds-9780300159455.html), read as a search extract). So the dinner uses two leaves.
- **2026:** the front door and the kitchen already exist in `now.js` and `denah.js`. Does the weather let rain in, and does he comment on being soaked by mistake?

## Accept when

- A new game can be played from the title to "KERIS" by keyboard and by touch, in both languages, with a save and reload at every step.
- A fishing detour, a lost sparring, leaving the dinner halfway, and taking the keris early all still lead to the end.
- Pictures of the dinner, the full plate, the mud and the kitchen look right at Deck size and on a phone.
- All suites pass, with focused tests for the steps and the save.
