# Snow Surprise: Boxing Rush — Narrative & Post-Fight Lines

## Premise
A winter challenger fights through 5 disguised bosses to stop **Empress Glacier** from locking the world in an eternal winter. Short 1-line intro briefs stay skippable so replay pacing and retention are never blocked.

## Post-Fight Lines (Per Boss)
- **Chilly Champ (`chilly_champ`):** *"Even a snowman melts when you read the hooks—take my icicle uppercut and crack the next shell."*
- **Jack-in-the-Gift (`jack_gift`):** *"Pop goes the spring! My coils are yours—time the snap before the frost gets heavier."*
- **Coal-Crusher Yeti (`coal_yeti`):** *"The furnace cools, kid. Carry the ember rush up the ridge, just don't burn your own knuckles."*
- **Baron Peppermint (`baron_peppermint`):** *"Classy footwork... bitter finish. Use the mint chill to slow the storm ahead."*
- **Empress Glacier — Phase 1 (`empress_glacier`):** *"You broke my outer court? Good—now witness the true sovereign of eternal winter."*

## Predetermined Endings (No Final Choice)
Once **Empress Glacier — True Form (Phase 2)** is defeated, the player **no longer gets a choice** (`final_choice` is removed). All 3 endings are already locked in by the **Spare / Eliminate** decisions made on the 4 previous bosses (`chilly_champ`, `jack_gift`, `coal_yeti`, `baron_peppermint`). **All 3 count equally as a Run Victory** (`VictoryBonus = 5000 + timeBonus`) for completion, rank, and leaderboard submission:
- **Spare End (4/4 spared):** Automatically plays after defeating Empress Glacier Phase 2. She is spared, her dragon carries her away, and the other bosses each go their separate ways or return to their families.
- **Neutral (1–3 eliminated):** Automatically plays after defeating Empress Glacier Phase 2. Reuses the original `finish_empress` ("Finish") ending from the initial scenario.
- **Finish End (4/4 eliminated):** After clearing Empress Glacier's 2 phases, the player automatically faces her giant **Dragon**. Upon defeating it, both the Queen and her dragon dissolve (like snowflakes), and the rest plays out like **Neutral**.
