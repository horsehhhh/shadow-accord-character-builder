# Changelog

All notable changes to the Shadow Accord Character Builder will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## ⚖️ Legal Disclaimer

**Shadow Accord Character Builder** is an unofficial, fan-created tool for the Shadow Accord RPG system. This project is not affiliated with, endorsed by, or connected to the creators or publishers of Shadow Accord, World of Darkness, or any related intellectual properties.

- **Shadow Accord** and related game content are the intellectual property of their respective creators
- **World of Darkness** and associated trademarks are owned by Modiphius Entertainment and Paradox Interactive
- This character builder is created and maintained by fans for the fan community
- No copyright infringement is intended
- This tool is provided free of charge for personal, non-commercial use only

All game mechanics, character data, and rulebook references implemented in this application remain the intellectual property of their original creators. This project serves only as a digital tool to assist players in character creation and management.

---

## [Unreleased]

### Added
- **Shifter changing-breed selection**: Character creation now selects a changing breed before showing its subfactions. Bastet tribe cards show only tribe-specific fundamentals and Yava; shared fundamentals are shown separately.
- **Bastet 2026 creation**: Added the six Bastet tribes, their breed and Pryio gifts, starting Rage, Yava, rank requirements, and tribe-specific fundamentals. Existing characters are not converted.
- **Grondr 2026 creation**: Added Homid, Scrofa, and Natus breeds, selectable Bane Charm cards with levels 1-3, Fire/Silver scorches, fundamentals, numeric rank 0-4, optional rank names, and the 2026 starting-rank gift requirement. Breed and role cards also list levels 1-3. Existing characters are not converted.
- **Gurahl 2026 creation**: Added Homid and Ursine breeds, Arcas through Rishi Auspices, Ice Stalker and River Keeper tribes, named ranks, Fire/Silver scorches, and Ursine Stamina. Starting Auspice and rank requirements are enforced. Existing characters are not converted.
- **Fallen Fera 2026 conversion**: Added original Fera tribe selection, special Fallen subfaction names, mandatory derangement selection, and a source-defined Wyrm Gift innate choice. The original tribe's full gift/lore mechanics remain conversion-specific; existing characters are not converted.
- **Corax 2026 creation**: Added Homid and Corvid breeds, Rising/Apex/Setting/Eclipse solar phases, Morrigan's Aspirants, Lycius, Hrafnar, and Orev archetypes, Gold/Fire scorches, and named ranks. Existing characters are not converted.
- **Cross-breed Shifter gift sharing**: 2026 Shifters can learn Shifter breed, tribe, and other shared gift trees with learned XP costs, excluding Gaian Role/Auspice trees. Ratkin Madness automatically prompts for a derangement when a non-Ratkin/non-Ratkin Kinfolk learns a Ratkin gift.
- **Ratkin 2026 creation**: Added Homid, Rodens, and Natus breeds, four Ratkin Aspects, Children of Rat, mandatory derangements, named Pup-through-Teppen ranks, and Pup breed-only innates. Existing characters are not converted.
- **Ananasi 2026 creation**: Added breed, faction, aspect, purpose, Blood, and rank selection with the new gift trees and fundamentals. Existing Ananasi characters are not converted.
- **Freebie XP wizard: Stats tab** — New "Stats" tab in the character creation freebie point wizard lets players spend their 27 starting XP on Energy (3 XP), Willpower (6 XP), and Virtue/Angst (2 XP) directly during character creation, matching the existing Character Manager advancement costs. Wraiths see the Angst-specific increase/reduce controls instead of the standard virtue buy/remove buttons.

### Fixed
- **Offline character persistence**: Settings autosave now preserves locally saved characters instead of overwriting them.
- **Local character deletion**: Characters with numeric local IDs can now be deleted successfully.
- **Ananasi power references**: Updated Shifter source tags for Absorb Magic, Aggravated Claws, Poison Immunity, and Venomous Bite; renamed Venom Blood to Poison Blood while retaining the old search term.
- **Bone Gnawer fundamentals**: New Bone Gnawer characters receive Poison Immunity; switching tribes during creation removes only the automatic grant.
- **Garou starting ranks**: Newly created Garou cannot start as Elder and must meet their rank's level-three gift requirement before finalizing freebie spending. Existing characters are unaffected.
- **Kinfolk merit pricing**: Kinfolk uses progressive merit pricing and counts toward future merits without changing existing XP balances. Gifted Kinfolk receive it free, and later purchases retain their adjusted refund amount.
- **Shifter breed restrictions**: Red Talons may select Natus or Lupus but not Homid; Ananasi, Corax, and Gurahl cannot select Natus. Character creation prevents continuing with an incompatible selected breed.
- **Shifter and Gifted Kinfolk gift advancement**: Gift purchases follow the level pyramid, and characters with an existing imbalance can purchase gifts that work toward restoring it.
- **Mage NPC creator data corrected**: Mage NPCs now use the correct available lore and magic trees, including Mage Pillar trees, and show the Quintessence stat.
- **NPC creator tree sources clarified**: Power trees for multi-faction NPCs now display their faction or source labels so characters with shared or overlapping trees are easier to identify.
- **Human NPC subfaction trees isolated**: Human subfaction tree suggestions are now restricted to the selected subfaction, and claimed trees are excluded from non-claimed human subfactions.
- **Android APK build workflow repaired**: Removed the redundant Android SDK setup action that broke builds after its upstream `tools` package removal.
- **Power database NPC Only tags corrected**: CLAWS, FORTITUDE (ST), and TOUGH FORM incorrectly had "NPC Only" in the power database — removed per rulebook. SENSE FAE OATH was missing its "NPC Only" tag — added per rulebook.
- **Power Index NPC Only filter false positive**: "Hide NPC Only Powers" filter was incorrectly hiding the PC power BESTOW POWER because its description *references* "NPC Only tag" as a restriction. Regex now anchors to the start of the description so only powers actually tagged NPC Only are hidden.

### Added
- **Klaive builder (2026 draft): Full Steps 2–5** — Both `MagicItemWizard.js` and `TokenWizardDraft.js` now implement the complete spirit-binding process per rulebook:
  - Step 2: Power (optional, existing)
  - Step 3: Passive Trait — +1 Damage (+4 att), +2 Damage (+6 att), and/or weapon damage type
  - Step 4: 2nd Benefit — choose Power or Passive Trait (same options as Steps 2–3)
  - Step 5: Scorch — select damage type to add scorch effect
  - Grand Klaive shows independent Steps 2–5 for each spirit
- Attunement formula updated to include passive/scorch costs for each spirit
- Reset button and `resetKlaive()` clear all new step 3–5 state
- Add to Cart detail string expanded to include passive/scorch info per spirit

---

## [v0.6.5] - 2026-08-05

### ⚔️ Magic Item Wizard (2026 Draft)

#### Changed
- **Klaive builder replaced**: Removed old checkbox-based klaive toggle; replaced with a dedicated full klaive builder accessible via a "Magic Item / ⚔ Klaive" toggle at the top of the wizard
- **4 klaive modes**: Unfinished Klaive, Klaive (Finished), Unfinished Grand Klaive, Grand Klaive — switchable via mode selector grid
- **Unfinished klaive** shows fixed stats card (Silver 1H/2H, Gnosis, Att 3, Relic, 1 tag)
- **Finished klaive**: spirit name input, PowerSearch slot, mandatory ban flaw with att-reduction buttons (\u22120\u2013\u22124), optional 3rd flaw with att reduction, live attunement breakdown
- **Grand klaive**: two spirit name inputs (second must be a War Spirit), two PowerSearch slots, two mandatory ban flaws, optional 3rd flaw; breaking either ban rejects both spirits
- **Live attunement breakdown**: shows base 5 + each power cost \u2212 each flaw reduction with final att highlighted in colour
- **Tag count** shown at bottom of breakdown (1 / 2 / 3 tags depending on mode)

### 🎯 Token Wizards

#### Changed
- **Teaching dropdowns grouped**: Both TokenWizard (2025) and TokenWizardDraft (2026) now group teaching tree options by type (Auspice, Breed, Tribe, Vampire Clan, Discipline, etc.) with alphabetical ordering within each group
- **Faith / Mists removed**: Energy type dropdowns in TokenWizardDraft no longer include Faith or Mists

---

## [v0.6.4] - 2026-08-05

### 🏠 Main Menu

#### Changed
- **Rules & Rituals moved up**: Swapped position with Settings so the rulebook is visible without scrolling on mobile (Android APK)
- **Character delete fix**: Deleting a character now correctly persists to localStorage so it doesn't reappear after reload when offline/unauthenticated

---

## [v0.6.3] - 2026-08-04

### 🗂️ NPC Bank

#### Added
- **NPC Bank tab**: Save NPCs to a persistent bank (local storage + cloud sync when logged in)
- **Saved NPCs grid**: Browse saved NPCs with Load, Print, and Delete actions per entry
- **Save to Bank button**: Appears in header when on the Create tab; validates name before saving
- **Load NPC**: Populates the full form from a saved entry; faction reactive effects suppressed during load to prevent overwriting
- **Print from bank**: Print a saved NPC's sheet directly without loading it into the form first
- **Cloud sync**: When authenticated, bank syncs to `/api/npcs` backend endpoint; falls back to localStorage

---

## [v0.6.2] - 2026-08-04

### ✨ Features

#### Added
- **Character Clone**: Clone button (copy icon) in character management grid creates a deep copy with " (Copy)" suffix, synced to cloud or local depending on auth state
- **NPC Print Sheet**: Black-and-white print-optimised sheet for NPCs (opens in browser print dialog); includes all stats, trees, special abilities, skills, merits, and notes
- **NPC Power System Redesign**: Power picker replaced with tree+level model matching character creation — pick tree name (with faction-keyed autocomplete datalist), level 1–5, and Innate/Learned category; separate Special Abilities freeform list
- **NPC Bank Backend**: `/api/npcs` endpoints (GET/POST/DELETE) with MongoDB model, ownership validation, and `npcBankAPI` client helper in `api.js`

---



### 🃏 NPC Creator

#### Added
- **Monster faction**: Full Monster support in NPC Creator — Fright/Horror/Terror/Legend types with stat reference table (health, energy, WP, power, immunity, augment ranges), Health field, Augment field, Realmbound/Umbrabound radio, Spend Health as Energy checkbox, Sense Faction response field, Scorch type picker (add/remove tags), Immunities list with optional "unless" condition, Weaknesses list with optional "when" condition
- **Legend auto-Legendary**: Selecting Legend type auto-sets the LEGENDARY badge; Umbrabound auto-adds Umbra Sight to fundamentals

#### Changed
- **NPC card redesign**: Replaced stat boxes with a structured two-column stat table (Faction, Sub-Faction, Energy, Willpower, Virtue, Regen Rate, Health/Augment for Monsters); faction-specific details now displayed as a **Faction Specifics** section with generated descriptive text (e.g. "Umbrabound. Goes to Dead if forced into the Realm."); power sections use cleaner divider-separated layout; header shows name prominently with italic title and right-aligned badges (⚑ LEGENDARY, ☠ PERMATAINTED)
- **Monster card**: Scorch, Immunities, Weaknesses shown as a dedicated stat table below the core stats

### 🧿 Magic Item Wizards

#### Changed
- **Item card redesign (both wizards)**: Dark amber gradient background with gold accent border lines; item name in large uppercase bold; Type · Energy subtitle; Klaive/Relic/Artifact/Tainted shown as colored badge chips (not list bullets); properties listed with ◆ bullets; attunement displayed as a large color-coded number (green < 6, amber 6–9, red 10+) in a footer bar

### 📖 Rulebook Viewer

#### Changed
- **Orientation-based default zoom**: PDF opens at 50% zoom on landscape screens (desktop / phone landscape), 100% on portrait screens; Fit button respects the same logic on click

---

## [v0.6.0] - 2026-08-04

### 🔒 Storyteller Suite

#### Added
- **Magic Item Wizard (2026 Draft)**: Step-based ST item calculator implementing 2026 draft rules — power selection with faction-matched cost modifiers (rare/corrupted/not-available), passive trait, 2nd benefit, scorch, full new flaw table with per-flaw attunement reductions, Klaive/Grand Klaive/Unfinished Klaive support (auto-sets Gnosis, shows Agg Damage on tag), ST free modifier, attunement breakdown and amber item tag preview
- **Magic Item Wizard (2025 Rules)**: ST item calculator for current rules — two benefit slots, specific damage type cost table (voted Damage Type Attunements proposal), relic modifier, scorch with conflict detection, flaw list with ST-adjustable reduction, ST free modifier, item tag preview
- **Token Reward Calculator (2025 Rules)**: ST compensation calculator — XP/Silver/Teaching/Ritual/Magic Item spend tabs, cart with running balance and over-budget warning, 2025 item builder with attunement adjusters (X/Y sliders), item tag preview
- **Token Reward Calculator (2026 Draft)**: Same calculator shell using 2026 step-based item builder — Klaive/Grand Klaive/Unfinished Klaive support, item tag preview with Agg Damage line, attunement adjusters

#### Changed
- **Damage Type Attunements**: All item tools updated to use specific damage type cost table — Agg (+5), Fire (+4), Blood/Dark/Light/Silver/Wolfsbane (+3), Gold/Holy/Iron (+2), Other (+1), replacing old binary Agg/non-Agg system
- **Agg Damage on weapons**: Agg now correctly appears in weapon damage type dropdown (was incorrectly excluded)
- **Shared powers data**: Extracted to `src/data/powersData.js` for reuse across Power Index and all four ST tools

---

## [v0.5.3] - 2026-05-12

### 📖 Rulebook Sync

#### Changed
- **Entrancement**: Updated Blood Oath references to Blood Burden — target is now "Blood Bound", effect called "Burden", Willpower resistance explicitly permitted even when normally prohibited under a Blood Bond

---

## [v0.5.2] - 2026-05-12

### 📖 Rulebook Sync

#### Changed
- **Test Oath → Test Blood Bond**: Renamed power and call; updated description to reference Blood Bond instead of Blood Oath (p. 149)

---

## [v0.5.1] - 2026-05-12

### 📖 Rulebook Sync

#### Changed
- **Shatter**: Sig call volume requirement updated to "as loud as you safely can" (p. 144)
- **Telepathy**: Added "does not count as an attack" and Gauntlet use via "Breach" meta call (p. 147)

---

## [v0.5.0] - 2026-05-12

### 📖 Rulebook Sync

#### Changed
- **Majesty**: Updated Blood Oath references to Blood Burden — targets are now "Blood Bound", the effect is called "Burden", and Willpower resistance is explicitly permitted even when it normally wouldn't be under a Blood Bond (p. 137)

---

## [v0.4.9] - 2026-05-12

### 📖 Rulebook Sync

#### Changed
- **Mask of a Thousand Faces**: Clarified garb requirements — can disguise without face covering or with a second layer of garb, and may wear a different set of garb (p. 137)

---

## [v0.4.8] - 2026-05-12

### 📖 Rulebook Sync

#### Changed
- **Leech of Fear**: Added max Energy cap — "to a maximum of 10 more Energy" (p. 134)

---

## [v0.4.7] - 2026-05-06

### 📖 Rulebook Sync

#### Changed
- **Rituals skill**: Updated level 2 name to "Journey Level Scribe" (was "Journey Scribe") and level 3 to "Expert Level Scribe" (was "Expert Scribe"); Research reward now specifies "Complex Public/Guarded" ritual; Thesis reward now specifies "Expert Public/Guarded/Secret" ritual (p. 122)

---

## [v0.4.6] - 2026-05-06

### 🌑 Wraith Overhaul, Living/Unliving Traits & 2026 Rulebook Sync

#### Added
- **Living/Unliving trait system**: New `getCharacterTrait()` helper returns `'Living'` or `'Unliving'` based on faction/subfaction (Vampire + Wraith → Unliving; Human `claimed_gorgon` → Unliving; all others → Living). Displayed as a coloured badge in the Overview tab's new "Character Traits" card. Unliving characters also show a "Cannot be healed by Medicine" note
- **Trait note in PDF**: Attunement/Notes rows now prepend `Trait: Unliving` + `Cannot be healed by Medicine.` (2 rows) or `Trait: Living` (1 row) before the character's own notes
- **Deathsight fundamentals**: Wraith characters now have two new faction fundamental powers — `Sense Maximum Health` and `Sense Living` — automatically added via the fundamental-powers migration on load. Costs follow the standard power-cost lookup rather than being hardcoded as Free
- **Specter creation path**: New "Are you a Specter?" toggle in wraith creation (Step 1). Selecting Yes sets Angst to 10 and unlocks Dark Arcanoi trees for innate selection. Selecting No resets Angst to 4 and removes any dark arcanos innates. The `specter` boolean is a creation-only flag — it is stripped from the saved character on finalisation (Specter status is inferred from `stats.virtue >= 10`)
- **Dark Arcanoi creation gating**: Dark Arcanoi trees in wraith creation are disabled with a "Specter only" corner label unless the Specter toggle is set to Yes
- **Wraith PDF subfaction fields**: Exported sheet now populates `Subfaction1` = Legion, `Subfaction2` = Guild, `Subfaction3` = "Specter" (if `stats.virtue >= 10`) instead of the generic `character.subfaction`
- **Wraith free lores at creation**: `assignFreeLore` now grants the matching legion lore and guild lore automatically for new wraith characters (e.g. `iron_legion_lore`, `monitors_lore`)
- **Wraith character sheet info**: Overview tab replaces the single Subfaction row with separate Legion, Guild, and conditional Specter rows for wraith characters
- **Wraith header subtitle**: Character card subtitle now shows `· Legion · Guild · Specter` (formatted) instead of the raw subfaction field
- **Puppet Control power**: New Wraith Level 3 Puppetry power added to both the power tree CSV and PowerIndex. Type MENTAL, cost 1 Energy, call "Breach Puppetry: [Command]", Unresistable. Replaces Possession at level 3
- **Sense Living power**: New Wraith fundamental power added to PowerIndex. Type SENSORY, cost None, call "Sense Living", includes Pale Aura interaction note
- **Innate Fallen Paths for Sorcerers**: Sorcerers can now select Fallen Path trees as their innate selection during character creation. Fallen Paths use the same innate cost tier (3/6/9 XP) but require Taint + Demon Patron approved by CG before use in-game. Section description updated to explain the slot rules

#### Changed
- **Puppetry level 3**: Renamed from Possession to Puppet Control in both the power tree CSV and PowerIndex. Possession moved to "ST Powers" section in PowerIndex
- **Sorcerer innate tree selection — mutual exclusivity fix**: The creation wizard now correctly enforces that sorcerers choose **either** 2 Sorcerer Trees **or** 1 Fallen Path (never a mix). Sorcerer tree cards show "Fallen Path active" or "Slots full (2/2)" corner labels when locked; Fallen Path cards show "Sorcerer path active" or "1 path only" corner labels. Next button now accepts either 2 sorcerer trees or 1 fallen path as a valid completion state
- **Unbondable merit**: Updated description to use Blood Bond terminology per 2026 rulebook — requires three feedings (at least 10 min apart) from the same Vampire during the same event instead of the usual twice; clarified that existing Blood Bonds are not invalidated if purchased after bonding
- **Sense Maximum Health**: Updated sources in PowerIndex from "Vr1" to "Vr1 Wf" (now a wraith fundamental as well as a vampire power)
- **PDF fundamental power costs**: Fundamental powers now display their correct cost via `getPowerCost()` instead of hardcoded `'Free'` (e.g. Puppet Control correctly shows "1 Energy")

#### Fixed
- **Wraith "Commoner" subfaction bug**: Old wraith characters with a stale `subfaction: 'commoner'` (from before the legion/guild system) are now automatically migrated to `subfaction: ''` on load. All display, sheet, and PDF code skips `character.subfaction` for wraith characters entirely
- **Wraith missing fundamental powers**: Migration now automatically adds missing faction fundamental powers (including new Deathsight powers) to existing characters on load
- **PDF `getSubfactionDisplay`**: No longer includes `character.subfaction` in the display string for wraith characters

#### Removed
- **Mortwight**: Decommissioned. The Mortwight merit has been removed from the merits CSV. `lost_soul` special notes no longer reference Mortwight

---

## [v0.4.5] - 2026-05-06

### 📋 Merit Updates, Character Fields & 2026 Rulebook Sync

#### Added
- **Sire / Deed Name / Shadow fields**: New character state fields (`sire`, `deedname`) for Vampire and Shifter characters; displayed and editable in the Overview tab's Character Information panel; exported to the `Shadow/Deed Name/Sire` fields on the PDF (label auto-selects "Sire", "Deedname", or "Shadow" based on faction)
- **Character Information panel moved to Overview**: Name, Player, and the new Sire/Deedname fields are now in the Overview tab instead of the Advancement tab

#### Changed
- **Delirium merit**: Cost is now a flat 3 XP (non-progressive) for all non-Commoner characters; Commoners may still take it for free; added correct rulebook description text
- **Oracle merit prereq gating**: Oracle is now greyed out with a tooltip if the character does not meet at least one prerequisite (Theurge Auspice, Dementation 1, Fatalism 1, or Guidance skill ≥ 3); only non-dormant trees count toward power prerequisites
- **Pale Aura merit**: Updated description to reflect 2026 rulebook ("Answer Sense Faction as Human; answer Yes to Sense Living; treated as if you have Vitality")
- **Unbondable merit**: Updated description to reflect 2026 rulebook (requires three feedings 10 min apart from the same vampire during the same event, instead of two)
- **Rituals skill**: Updated level descriptions to match 2026 rulebook (Scribe / Journey Scribe / Expert Scribe progression with scroll turn-in mechanics)
- **Test Oath → Test Blood Bond**: Thaumaturgy Rego Vitae Level 1 power renamed to match 2026 rulebook

#### Fixed
- **Input keystroke drops**: Character Information text inputs now use `defaultValue` + `onBlur` instead of `value` + `onChange`, preventing dropped characters when typing quickly into async-state-bound fields

---

## [v0.4.4] - 2026-05-06

### 👨‍👩‍👧 Kinfolk Merit Fix + Merit Math Overhaul (Issue #7)

#### Changed
- **Kinfolk merit cost**: Changed from 1 XP to 3 XP to match rulebook
- **Free lores on creation**: A new character who takes the Kinfolk merit may now select their related tribe during character creation — choosing a tribe grants Shifter Faction Lore and that tribe's lore at no additional cost
- **Human merit cost formula fixed**: Human merit costs were off by 3 XP — they now correctly follow 0/3/6/9/12 (1st free, 2nd=3, 3rd=6...) instead of the previous wrong 0/6/9/12
- **Merit removal refund fixed**: Removing any merit now refunds the correct progressive slot cost (`3*N` for non-human, `3*(N-1)` for human) rather than always refunding a flat 3 XP — this fixes the XP gain/loss on add→remove round trips
- **Kinfolk/Delirium excluded from progressive cost**: Flat-cost merits (marked "Does not increase cost of future merits") are excluded from the merit count used to compute progressive costs for other merits; they also always cost/refund a flat 3 XP regardless of order
- **Creation freebie display fixed**: `calculateFreebieSpent` now uses a closed-form sum formula instead of calling `calculateXPCost` on already-owned merits (which double-counted and inflated displayed costs)

#### Added
- **Tribe selection UI**: Step 3 of character creation shows a tribe picker when the Kinfolk merit is selected, so players choose which shifter tribe they are related to (Garou tribes and Fera available, corrupted lineages excluded)

---

## [v0.4.3] - 2026-05-06

### 📄 PDF Fundamental Powers & Adv/Disadv Export (Issue #9)

#### Added
- **Fundamental powers on PDF**: `character.fundamentalPowers` (Regeneration 3, Sense Spirit, Frail, etc.) now populate the Advantages/Weaknesses rows on the character sheet export
- **Flaws, derangements, mutations on PDF**: `character.selfNerfs` entries (flaws, derangements, mutations, permataint) now appear below fundamental powers in the same row set
- **Ordering**: Fundamental powers first → self-nerfs → legacy free-text advantages field (fallback)
- **Extended row support**: Attempts up to 8 `AdvweaknessRow` fields (up from the previous hard limit of 4)

---

## [v0.4.2] - 2026-05-05

### 🔄 Faction Change Dormancy + Bug Fix

#### Added
- **Faction change dormant tags**: Powers from a character's original faction (e.g., vampire-turned-wraith with `originalFaction: 'vampire'`) are now marked with the amber DORMANT badge in the advancement panel — same visual treatment as human subfaction dormancy
- **PDF dormant label**: Dormant trees print as `"Tree Name (Dormant)"` in both the Learned Powers and Row fields of the exported character sheet

#### Fixed
- **Runtime crash on load**: Removed `gameData` from the `useEffect` dependency array for the one-time energy type migration — `gameData` was evaluated synchronously in the dep array before its `const` declaration, causing a Temporal Dead Zone `ReferenceError` on every load

---

## [v0.4.1] - 2026-05-05

### 😴 Dormant Power Tree Tags (Issue #12)

#### Added
- **Dormant DORMANT badges**: Human characters with multiple subfactions now see amber "DORMANT" pill badges on trees belonging to their inactive subfaction
- **Energy-type dormancy logic**: A tree is marked dormant when its subfaction's energy type (Vitae/Gnosis/Essence/Vitality) differs from the character's currently active energy type — matches rulebook rule "Characters can only use powers associated with their current Energy type"
- **Claimed Drone override**: Drone characters see all non-drone trees (Ghoul/Sorcerer/Kinfolk/etc.) marked dormant, reflecting the rulebook's "All other subfactions go dormant" rule
- **Amber dormant styling**: Dormant cards render with an amber border and background; the green checkmark is replaced with an amber DORMANT pill; applies in both Current Powers and Learn New Powers panels

#### Unchanged by design
- Claimed Fomori and Gorgon characters are never shown as dormant — they remain simultaneously active with their original subfaction per rulebook

---

## [v0.4.0] - 2026-05-05

### 🏷️ Power Tree Group System

#### Added - Rulebook-Accurate Category Taxonomy
- **📚 Official Group Names**: All 100+ power trees assigned to named categories matching rulebook terminology
  - **Vampire**: Clan Disciplines, Common Disciplines, Thaumaturgy, Dark Thaumaturgy
  - **Shifter**: Auspice, Breed, Tribe Gifts, Fera Gifts, Wyrm Gifts
  - **Wraith**: Arcanoi Trees, Dark Arcanoi Trees
  - **Human**: Sorcerer Trees, Fellowship Trees, Bounty Trees, Talent Trees, Fallen Paths, Claimed (Drone/Fomori/Gorgon)
- **👹 Claimed Tree Isolation**: Each claimed type (Drone/Fomori/Gorgon) has its own group — claimed characters cannot learn other claimed trees
- **🔧 Group-Based Code Logic**: XP cost calculation, PDF corrupt marking, advancement filters, and creation wizard validation all use group checks instead of hardcoded tree ID lists

#### Enhanced - Advancement Panel UI
- **📂 Grouped Section Headers**: Learnable trees now display under labeled category headers in the advancement panel
- **🔤 Alphabetical Within Groups**: Trees sorted alphabetically within each category
- **💀 Corrupt Groups Always Last**: Fallen Paths, Wyrm Gifts, Dark Arcanoi Trees, Dark Thaumaturgy, and Claimed trees always appear at the bottom
- **🔴 Red Corrupt Tree Cards**: Corrupt/dark tree cards render with red border and background; section headers also styled red for corrupt groups

### 🔧 Rulebook Data Fixes

#### Fixed - Power Tree Data
- **✅ Ravnos Clan Disciplines**: Corrected innate disciplines from Animalism/Fortitude/Chimerstry → Celerity/Obfuscate/Presence
- **✅ Valeren Warrior Level 3**: Corrected powers to Light Weapon and Vengeance of Samiel per rulebook
- **✅ Intimation, Pandemonium, Puppetry**: Corrected group from Dark Arcanoi to standard Arcanoi Trees

### 🧛 Ghoul Power System

#### Fixed - Character Creation & Manager
- **✅ Innate Trees**: Ghouls now correctly have Celerity, Fortitude, and Potence as innate trees (cost 3/6/9 XP)
- **✅ Free Potence 1**: Potence Level 1 automatically granted at creation per rulebook
- **✅ Character Manager**: Fixed "Limit Reached" on all powers — ghouls can now learn any vampire power tree at proper XP costs
- **✅ Removed Broken UI**: Removed duplicate innate tree selection panel from character creation that was blocking power assignment

---

## [v0.3.9] - 2026-05-05

### 🔧 Fixed - Wraith Creation UI

#### Fixed - Next Button Disabled Bug
- **🧟 Wraith Creation Progression**: Fixed Next button remaining disabled even when all wraith subfaction fields were completed
- **Root Cause**: Validation logic was checking for non-existent `subfaction` field instead of `legion` field for wraiths
- **Solution**: Updated validation to check `!newCharacter.legion` (required) instead of `!newCharacter.subfaction`

#### Fixed - Human Base Energy
- **📊 Energy Correction**: Human faction base energy corrected to 10 (base starting value); max cap remains 15 for advancement

### ✨ Enhanced - Wraith Subfaction System
- **🧟 Three-Slot Subfaction Structure**: Legion (required), Guild (optional), Specter Status (tracked)
- **📚 28 New Purchasable Lores**: All guilds and legions — Common (12), Uncommon (10), Rare (5) including all named guilds and legions
- **✨ UI Improvements**: Legion and Guild display separately in character sheet and PDF exports

### 📄 PDF Export Formatting
- **🔤 Title Case Formatting**: Power names, skills, merits, lores, and subfactions now display in proper title case
- **✨ Underscore Replacement**: All underscore characters converted to spaces across all PDF fields

### 🧛 Ghoul Innate Tree Deduplication
- **✅ Clean Separation**: Celerity, Fortitude, Potence no longer appear twice in the Learn New Powers section

---

## [v0.3.8] - 2025-08-19

### 🔧 Enhanced Cloud Sync Diagnostics & Android Upload Fix

#### Enhanced - Cloud Character Synchronization
- **🔍 Comprehensive Diagnostics**: Added detailed diagnostic logging for character creation and cloud sync processes
- **🧪 Test Character Creation**: Enhanced test character creation feature with comprehensive error reporting and cloud sync verification
- **📱 Android Platform Support**: Improved Android APK cloud connectivity with enhanced CORS handling and mobile-specific debugging
- **🔄 Debug Information Panel**: Added comprehensive debug information section in Settings showing authentication status, platform detection, and character counts
- **⚡ Enhanced Error Reporting**: Improved error messages and logging throughout the character creation and sync pipeline

#### Fixed - Android APK Character Upload Issue
- **✅ Authentication Bypass Fix**: Removed automatic authentication bypass for Capacitor/Android apps that was preventing proper token validation
- **✅ Dual Network Approach**: Implemented axios + fetch API fallback system specifically for Android networking compatibility
- **✅ Mobile Token Validation**: Added fetch-based authentication validation for mobile platforms before API calls
- **✅ Character Upload Resolution**: Fixed critical issue where Android APK could pull existing characters but couldn't upload new ones
- **✅ Enhanced Android Headers**: Added Android-specific axios configuration with proper User-Agent and timeout settings

#### Fixed - Cloud Connectivity Issues
- **✅ CORS Resolution**: Fixed CORS issues preventing Android APK from connecting to cloud API
- **✅ API Endpoint Corrections**: Corrected health check endpoint from `/auth/status` to `/health` 
- **✅ Authentication State Management**: Improved authentication state handling to prevent aggressive auth clearing on non-auth errors
- **✅ Version Compatibility**: Updated version requirements to ensure cloud sync compatibility
- **✅ PDF Export for Electron**: Fixed PDF template loading issues in Electron desktop application

#### Technical Improvements
- **🔧 Enhanced API Service**: Updated API service with better mobile platform detection and error handling
- **🔧 Improved useCharacters Hook**: Added comprehensive pre-creation diagnostics and better error reporting
- **🔧 Railway Backend Integration**: Verified and optimized backend connectivity for all platforms
- **🔧 Build Process Enhancement**: Improved automated APK and EXE build process with sequential naming
- **🔧 Debug Tools**: Added function signature checking and comprehensive logging for troubleshooting

#### Platform Support
- **📱 Android APK**: Enhanced mobile support with improved network handling and debugging capabilities
- **💻 Electron Desktop**: Fixed PDF export functionality and improved desktop-specific features  
- **🌐 Web Browser**: Maintained full web functionality with cross-platform compatibility
- **☁️ Railway Cloud**: Optimized cloud backend integration with comprehensive logging and error tracking

---

## [v0.3.7] - 2025-08-17

### 🧙‍♂️ Expanded Sorcerer Power Tree Access

#### Enhanced - Character Advancement
- **🌟 Sorcerer Tree Expansion**: Sorcerers can now advance in all power trees, not just basic ones
- **💀 Corrupted Tree Access**: Added access to corrupted power trees (Death, Demonology, Madness, Ruin) for sorcerers
- **🤝 Fellowship Tree Access**: Sorcerers can now learn from all fellowship trees (ahl_i_batin, craftmason, messianic_voices, old_faith, order_of_hermes, spirit_talkers, valdaermen, veneficti)
- **💰 XP Cost Structure**: Sorcerers pay learned costs (6/9/12 XP) for corrupted and fellowship trees while maintaining innate costs (3/6/9 XP) for basic trees
- **📝 UI Updates**: Updated character advancement interface descriptions and help text to reflect expanded tree access

#### Technical Improvements
- **🔄 Power Tree Filtering**: Modified power tree filtering logic in character advancement to include corrupted and fellowship trees for sorcerers
- **📊 Cost Calculation**: Maintained proper XP cost differentiation between innate and learned trees
- **🎮 User Experience**: Enhanced advancement interface with clearer descriptions of available power trees

---

## [v0.3.6] - 2025-08-17

### 🔐 Version Control System

#### Enhanced - Cloud Compatibility
- **🚫 Old Version Blocking**: Apps older than minimum version cannot connect to cloud API to prevent data corruption
- **⚡ Immediate Character Refresh**: Characters now load instantly after login instead of requiring page refresh
- **🔄 Enhanced Authentication Flow**: Dual callback system ensures characters sync immediately on successful login
- **📡 API Version Headers**: All requests include version information for server-side compatibility checking
- **⚠️ Version Error Handling**: Clear error messages when app version is incompatible with cloud services
- **🛡️ Graceful Degradation**: Incompatible versions fall back to localStorage-only mode automatically
- **🔧 Centralized Version Management**: Single version.js file controls app version and compatibility rules

---

## [v0.3.5] - 2025-08-17

### 🧙‍♂️ Expanded Sorcerer Power Tree Access

#### Enhanced - Character Advancement
- **🌟 Sorcerer Tree Expansion**: Sorcerers can now advance in all power trees, not just basic ones
- **💀 Corrupted Tree Access**: Added access to corrupted power trees (Death, Demonology, Madness, Ruin) for sorcerers
- **🤝 Fellowship Tree Access**: Sorcerers can now learn from all fellowship trees (ahl_i_batin, craftmason, messianic_voices, old_faith, order_of_hermes, spirit_talkers, valdaermen, veneficti)
- **💰 XP Cost Structure**: Sorcerers pay learned costs (6/9/12 XP) for corrupted and fellowship trees while maintaining innate costs (3/6/9 XP) for basic trees
- **📝 UI Updates**: Updated character advancement interface descriptions and help text to reflect expanded tree access

#### Technical Improvements
- **🔄 Power Tree Filtering**: Modified power tree filtering logic in character advancement to include corrupted and fellowship trees for sorcerers
- **📊 Cost Calculation**: Maintained proper XP cost differentiation between innate and learned trees
- **🎮 User Experience**: Enhanced advancement interface with clearer descriptions of available power trees

---

## [v0.3.2] - 2025-07-30

### 🎯 Complete Power & Advancement System Overhaul

#### Fixed - Power Saving System
- **✅ Complete Cloud Sync Conversion**: Systematically converted all character advancement buttons from local-only state updates to cloud synchronization
- **✅ Power Learning Persistence**: All power advancement buttons now properly save to database instead of only updating local state
- **✅ Merit Management**: Merit addition and removal buttons now sync to cloud with proper XP calculation
- **✅ Stat Advancement**: Energy, Willpower, and other stat modification buttons now persist to database
- **✅ XP System Integration**: Check-in XP, manual XP adjustments, and all XP-related changes now save to cloud
- **✅ Lore System**: Lore purchase and removal buttons now properly sync with database
- **✅ Character Limitations**: Self-nerf form and limitation removal now persist to cloud
- **✅ Faction Change Powers**: Free faction change power selections now save correctly

#### Fixed - Database Query Security & Performance
- **🔒 Search Filter Security**: Fixed critical bug where search filters were overwriting user authentication, preventing cross-user data contamination
- **🔍 ObjectId Query Optimization**: Implemented comprehensive `$and` query structure to handle MongoDB ObjectId vs string comparisons
- **⚡ Authentication Preservation**: Search and faction filters now preserve user authentication instead of destroying it
- **🚫 500 Error Resolution**: Fixed undefined reference errors in backend logging that were causing server crashes

#### Fixed - API & Infrastructure
- **🌐 API URL Correction**: Fixed API base URL from `shadowaccordapi` to `shadowaccordcharacterbuilder` for proper connectivity
- **🔧 Character Deletion**: Fixed character deletion functionality to properly call cloud API instead of local-only removal
- **📡 Railway Deployment**: Established Railway CLI access for real-time debugging and deployment monitoring
- **🔄 Error Handling**: Improved cloud sync error handling with proper fallback mechanisms

#### Added - Security & Privacy Enhancements
- **🔒 Email Privacy Protection**: User emails are now hidden from all API responses except user's own profile
- **🛡️ Admin Route Security**: Admin endpoints now require proper authentication and role verification
- **🔐 Stronger Password Requirements**: Minimum 8 characters with letter + number/special character requirement
- **🚫 Password Protection**: Passwords are bcrypt hashed and never exposed in any API response
- **📧 Privacy Compliance**: Only usernames visible to other users, emails remain private

#### User Experience
- **📱 Optional Login**: Login is completely optional - only required if you want cloud save functionality across devices
- **💾 Hybrid Storage**: App works fully offline with localStorage, cloud sync available when logged in
- **🔄 Seamless Experience**: All character creation and management works without an account

#### Technical Improvements
- **⚡ Systematic Pattern Conversion**: Converted ~15+ advancement buttons from `newCharacters[currentCharacterIndex] = updated; setCharacters(newCharacters)` pattern to `await updateCurrentCharacter(updated)` pattern
- **🛡️ Security Hardening**: All user queries now use secure `$and` structure to prevent authentication bypass
- **📊 Database Operations**: All character modifications now properly call `charactersAPI.update()` for cloud persistence
- **🎮 User Experience**: Character changes now persist across sessions and page refreshes

#### Validated Functionality
- **✅ All 17 characters load correctly** from cloud database
- **✅ Character deletion works** via cloud API
- **✅ Power advancement saves** to database permanently  
- **✅ Merit changes persist** across sessions
- **✅ XP adjustments sync** to cloud properly
- **✅ Search and filtering secure** without data leakage
- **✅ No cross-user data contamination** confirmed

---

## [v0.3.1] - 2025-07-29

### 🔧 Major Cloud Synchronization Fixes

#### Fixed - Critical Issues
- **Character Creation Integration**: App was only saving characters to local state, never calling cloud save functions
- **Required Field Validation Blocking**: Backend validation required non-empty name, player, faction, subfaction but characters start with empty values
- **API Data Format Issue**: Corrected character creation API to send character data in the format expected by backend validation
- **Character Data Retrieval**: Fixed backend character list endpoint to return complete character objects instead of limited field selection
- **Missing Character Components**: Backend now properly returns stats, skills, powers, merits, and all nested character data structures
- **Cloud Save Failures**: Resolved character creation failures by properly spreading character data instead of nesting in `characterData` field
- **Data Structure Mismatch**: Fixed fundamental disconnect between frontend character object structure and backend API expectations

#### Added - Cloud Integration
- **Character Creation Cloud Calls**: Added `cloudCreateCharacter()` call after local character creation to sync to cloud storage
- **Faction Change Cloud Updates**: Added `cloudUpdateCharacter()` call for faction changes to update existing cloud characters
- **Error Handling**: Comprehensive try/catch blocks with detailed logging for cloud save attempts and failures
- **Fallback Behavior**: Cloud save failures fall back gracefully to local storage with user notification

#### Enhanced - Debugging & Monitoring
- **Comprehensive API Debugging**: Added detailed logging throughout API service layer for request/response tracking
- **Authentication Token Monitoring**: Enhanced logging to track token presence and authentication state during API calls
- **Character Operation Logging**: Added detailed console output for character creation, loading, and error scenarios
- **Backend Request Logging**: Added server-side logging for character creation requests, validation, and database operations
- **API Error Reporting**: Improved error handling with full response data logging for easier troubleshooting
- **Cloud Sync Visibility**: Added detailed console logs to track character sync attempts and success/failure states

#### Technical Details
- **Backend Model Updates**: Made name, player, faction, subfaction optional with default empty string values in Character schema
- **API Route Validation**: Changed validation from `.notEmpty()` to `.optional()` for character creation fields
- **Character List Query**: Removed `.select()` filtering from backend character list route to return complete character data
- **API Service Fixes**: Fixed `charactersAPI.create()` to spread character data directly instead of wrapping in nested object
- **Request Interceptors**: Added comprehensive request/response interceptors in API service for debugging
- **Hook Integration**: Enhanced error reporting in `useCharacters.js` hook with detailed API error information
- **Authentication Tracking**: Improved authentication state tracking and token validation logging

---

## [v0.3.0] - 2025-07-29

### 🌐 Major Release: Full-Stack Web Application

#### Added
- **Cloud Character Storage**: Complete backend with Node.js/Express, MongoDB Atlas database, and JWT authentication
- **Cross-Device Synchronization**: Characters automatically sync across all devices when logged in
- **Web Application Deployment**: Live at [shadowaccordcharacterbuilder.up.railway.app](https://shadowaccordcharacterbuilder.up.railway.app)
- **API Backend**: RESTful API deployed at [shadowaccordapi.up.railway.app](https://shadowaccordapi.up.railway.app)
- **User Authentication System**: Secure registration, login, logout, and password reset functionality
- **Hybrid Storage Model**: Smart system using localStorage for offline access and cloud storage for cross-device sync
- **Smart Environment Detection**: Automatically detects and adapts API endpoints for production, development, and mobile platforms
- **Railway Hosting**: Professional deployment on Railway platform with custom domains

#### Enhanced User Experience
- **Minimizable Authentication Panel**: Toggle-able auth interface that can be collapsed to stay out of the way
- **Right-Side Positioning**: Moved authentication components to top-right corner for less intrusive experience
- **Home Screen Only Authentication**: Login interface only appears on main menu, hidden during character creation/editing
- **Improved Visual Design**: Subtle, less imposing authentication interface with transparency and refined styling
- **System Status Dashboard**: Comprehensive status information moved to Settings section with detailed storage info

#### Backend Infrastructure
- **Express.js API Server**: Complete REST API with character CRUD operations, user management, and authentication
- **MongoDB Atlas Integration**: Cloud database with proper indexing and data validation
- **JWT Security**: Secure token-based authentication with 24-hour expiration and refresh capabilities
- **Password Security**: bcryptjs hashing with salt rounds for secure password storage
- **CORS Configuration**: Proper cross-origin resource sharing for frontend-backend communication
- **Error Handling**: Comprehensive error responses and logging for debugging and monitoring

#### Developer Experience
- **Environment Variables**: Secure configuration management for database connections and JWT secrets
- **Git Workflow**: Proper version control with meaningful commits and deployment automation
- **API Documentation**: RESTful endpoints for authentication and character management
- **Cross-Platform Compatibility**: Backend works seamlessly with web, Electron, and mobile versions

#### Migration & Data Safety
- **Automatic Migration System**: Seamlessly migrates existing localStorage characters to cloud storage
- **Data Validation**: Server-side validation ensures data integrity during cloud operations
- **Backup Preservation**: Local storage preserved as fallback while cloud sync is active
- **Character Conflict Resolution**: Smart handling of character updates across multiple devices

### Fixed
- **Authentication Flow**: Resolved CORS issues and callback errors during user registration/login
- **Domain Configuration**: Fixed Railway deployment issues with custom domain setup
- **API Response Handling**: Improved error handling for network failures and server issues

### Changed
- **Storage Architecture**: Upgraded from localStorage-only to hybrid local/cloud storage model
- **Authentication UI**: Redesigned for better user experience with minimize/maximize functionality
- **Settings Organization**: Consolidated system status and cloud sync information into Settings panel
- **Application Scope**: Evolved from local tool to full-featured web application with cloud capabilities

### Technical Improvements
- **API Service Layer**: Clean separation of concerns with dedicated API service module
- **Authentication State Management**: Improved state handling across components with proper context
- **Network Resilience**: Graceful fallback to local storage when cloud services are unavailable
- **Performance Optimization**: Efficient API calls and data synchronization to minimize bandwidth usage

## [v0.1.9] - 2025-07-24

### Fixed
- **PDF Export in Android APK**: Fixed critical issue where PDF export failed in Android APK builds
- **Cross-Platform File Operations**: Resolved blob download limitations on mobile devices

### Added
- **Capacitor Filesystem Integration**: Added @capacitor/filesystem plugin for cross-platform file operations
- **Universal Download Function**: Created downloadFile() helper that works across web, Electron, and Android platforms
- **Android File Saving**: PDFs now save to Android Documents folder with user notification
- **Enhanced Mobile Support**: Updated loadPdfFile() function to support Capacitor/Android environments with web fetch fallback

### Changed
- **PDF Export Architecture**: Replaced web-only blob download methods with cross-platform file saving approach
- **Error Handling**: Enhanced PDF export error handling for mobile environments

## [v0.1.8] - 2025-07-24

### Fixed
- **PDF Export in Electron Builds**: Fixed critical issue where PDF export failed in built Electron executable (.exe) files
- **ESLint Warnings**: Resolved React hooks exhaustive-deps warnings by properly wrapping formatDisplayText in useCallback
- **Build Configuration**: Updated package.json to include all necessary PDF template files and preload script

### Added
- **IPC Communication**: Added Inter-Process Communication handlers to Electron main process for secure PDF file loading
- **Preload Script**: Created preload.js to safely expose PDF loading functionality to renderer process
- **Universal PDF Loading**: Implemented loadPdfFile() helper function that works in both web browsers and Electron apps
- **Enhanced Error Handling**: Added comprehensive error messages with environment detection for PDF export failures
- **Debug Logging**: Added detailed logging for PDF export troubleshooting and debugging

### Changed
- **Author Information**: Updated git configuration and package.json author from "Shadow Accord Team" to "horsehhhh and Claude"
- **README**: Enhanced with proper project information and author credits
- **Code Quality**: Build now compiles with zero ESLint warnings

## [v0.1.7] - 2025-07-24

### Added
- **New PDF Template**: Updated PDF export to use "Shadow accord fixed fillable character sheet 7.24.pdf"
- **Rank/Generation System**: Added rank/generation tab to character manager with shifter ranks (cub, cliath, fostern, adren, athro, elder)
- **Power Cost System**: Implemented comprehensive power cost display with 177 total powers categorized by energy/willpower/virtue costs
- **Subfaction Field Mapping**: Added tribe (field 1), breed (field 2), auspice (field 3) mapping for shifters in PDF export

### Fixed
- **PDF Field Mappings**: Reorganized to innate powers (fields 1-3), learned powers first/second half (fields 4-48), skills (fields 49-63)
- **Power Name Display**: Fixed PDF export to show actual power names instead of "true"
- **Lore Field Issues**: Resolved lore field export problems and "[object Object]" display issues
- **Power Tree Names**: Removed "Gift" suffix from power tree names in PDF output

### Changed
- **Generation Range**: Updated vampire generations to 6th-13th (6th oldest, 13th youngest)
- **Merit Display**: Removed merit level numbers from PDF export
- **Character Creation**: Made shifters select rank during creation as mandatory step

## [v0.1.6] - 2025-07-23

### Added
- **Enhanced Natus System**: Redesigned Natus mandatory flaw system to match derangement patterns
- **New Vampire Power Trees**: Added Deimos, Thaumaturgy: Rego Aquam, and 5 Dark Thaumaturgy paths
- **Automatic Permatainted Effects**: Implemented for corrupt power tree advancement (Death, Demonology, Wyrm gifts, Dark Thaumaturgy, Daimoinon)
- **Derangement Requirements**: Added automatic derangement requirement for Wyrm Madness gift advancement
- **Fundamental Permatainted Status**: Added for Drone, Gorgon, and Fomori claimed characters

### Changed
- **Tremere Clan Powers**: Updated to have Thaumaturgy: Rego Vitae as innate instead of generic Thaumaturgy

### Fixed
- **Natus Flaw Validation**: Fixed requirement validation and UI display issues

## [v0.1.5] - 2025-07-22

### Fixed
- **Critical Character Creation Error**: Resolved "Assignment to constant variable" error during character creation
- **Mutation Issues**: Fixed const variable mutations in handleFactionChangeTransformation, advanceCharacter, and reduceCharacter functions
- **Lore System Errors**: Fixed "some is not a function" error and data structure inconsistency by converting lore data from object to array format
- **State Management**: Ensured all character state updates follow React immutability requirements
- **Backward Compatibility**: Added defensive programming for existing character lores

### Changed
- **Error Handling**: Improved error handling and data migration for lore system
- **Character Display**: Enhanced to handle both old and new lore data formats

## [v0.1.4] - 2025-07-22

### Added
- **Sense Spirit Power**: Added as fundamental power to Gorgon faction, Claimed Drone, and Claimed Fomori characters
- **Enhanced Claimed Gorgon**: Now receives both Frail and Sense Spirit fundamental powers
- **Free Lore for Ghouls**: Automatically receive Vampire Lore during character creation
- **Clan Selection for Ghouls**: Optional clan selection with clan-specific lore rewards
- **Free Lore for Sorcerers**: Fellowship selection grants both Mage Lore and fellowship-specific lore
- **Enhanced UI**: Added clan selection step and fellowship benefits explanation

### Fixed
- **Clan Restrictions**: Added warnings for special bloodlines (Giovanni, Lamia)

## [v0.1.3] - 2025-07-23

### Changed
- **Natus Mandatory Flaw System**: Redesigned Natus flaw requirement to match derangement system patterns used by other subfactions
  - Replaced inline flaw selection with structured mandatory flaw selection interface
  - Added visual selection indicators and status tracking
  - Implemented proper source tracking with `source: 'natus'` for mandatory flaws
  - Updated character creation validation to check for Natus-specific mandatory flaw
  - Improved UI consistency with other subfaction requirement systems (Black Spiral Dancers, Fallen Fera)

### Fixed
- Natus flaw requirement now properly displays and validates at character creation
- Flaw selection interface now matches the visual design patterns of other mandatory systems

## [v0.1.2] - 2025-07-22

### Added
- **Claimed Status System**: Characters can now be "claimed" by supernatural forces while retaining their original heritage
  - Added support for Gorgon and Fomori claimed status for human subfactions
  - Characters can be Former Sorcerer/Ghoul/Gifted Kinfolk/Commoner claimed by Gorgon or Fomori
- **Dual Heritage Character Creation**:
  - Primary subfaction selection (Sorcerer, Ghoul, Gifted Kinfolk, Commoner)
  - Optional claimed status selection (Gorgon or Fomori) appears after subfaction selection
  - Fomori tree selection for claimed Fomori characters
- **Enhanced Power Access**:
  - Claimed characters gain access to both original subfaction powers and claimed supernatural powers
  - All powers from both heritage sources cost innate XP rates (3/6/9) instead of learned rates (6/12/18)
  - Separate power display sections for original powers and claimed status powers
- **Automatic Features**:
  - Gorgon claimed characters automatically receive the "Frail" fundamental power
  - Enhanced character validation for dual heritage combinations
  - Character review displays both original subfaction and claimed status information

### Changed
- **Character Creation Flow**: Streamlined UI flow where players select primary subfaction first, then optionally add claimed status
- **XP Cost Calculations**: Updated to treat claimed status powers as innate for dual heritage characters
- **Character Data Structure**: Extended character object to support `claimedStatus`, `selectedFomoriTree`, and `claimedInnateTreeIds` fields

### Technical
- Updated `createBlankCharacter()` function with new claimed status fields
- Enhanced `calculateXPCost()` function to handle dual heritage XP calculations
- Added claimed status validation logic to character creation process
- Implemented claimed status power display in Powers tab
- Added claimed status summary to character creation review section

## [v0.1.1] - Previous Release
### Added
- Initial character builder functionality
- Faction and subfaction selection
- Power tree management
- XP cost calculations
- Character persistence with localStorage

## [v0.1.0] - Initial Release
### Added
- Basic Shadow Accord character creation system
- Support for multiple factions (Human, Wraith, etc.)
- Power selection and management
- Character statistics tracking
