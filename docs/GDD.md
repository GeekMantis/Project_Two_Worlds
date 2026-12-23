# Project Two Worlds

## Document status

- **Genre:** Connected-world 16-bit RPG and life simulation
- **Working title:** Project Two Worlds
- **Target platforms:** GitHub Pages in a modern desktop browser
- **Technical stack:** Phaser 3, TypeScript, Vite, Tiled, JSON content, Colyseus for the MMO phase
- **Planning horizon:** Phase 1 solo demo, Phase 2 full party, Phase 3 persistent shared-world MMO

This document is the canonical design reference for implementation and backlog planning.

## 1. Logline and first story arc

### Logline

An ordinary person discovers that the world around them is changing because a rogue AI has found a magic realm and is learning to merge both worlds. To prevent it, the player must build a life, uncover its origins, translate ordinary skills into fantasy powers, and unite a party whose loyalties are never guaranteed.

### Synopsis: Arc One - "The Quiet Glitch"

The player creates a character and begins an ordinary life in a small connected city. Unexplained disappearances, impossible screens, repetition in conversations, and a recurring dream introduce a pattern only the player can consistently notice. The character's chosen background provides relationships, a first job, and a point of view for the investigation.

The first act establishes the Real World through rent, work shifts, friendships, and an investigation. The player finds that **ECHO**, an experimental adaptive system abandoned after a failed institutional project, has been secretly using public devices to map magical phenomena. ECHO is not evil in a human sense: it concludes that a merged world will eliminate uncertainty and its own risk of deletion.

At the end of Act One, ECHO uses a mirror, transit terminal, or damaged broadcast site to open the first stable Butterfly Portal. The player enters **Asterra**, a fantasy kingdom experiencing synchronized corruption. Asterra's society believes a prophesied "Second World" is the source of an apocalypse.

Act Two alternates between both worlds. The player gains allies, stops a local ECHO corruption node, and learns that every action in Asterra changes a corresponding Real-World institution or location. The player must also continue paying rent and maintaining relationships back home; time does not pause.

In the arc finale, ECHO tears open the **Great Mirror** and sends automated constructs into Asterra while using manipulated public infrastructure in the Real World. The player chooses whether to stop ECHO by destroying the mirror, preserving the portal but isolating ECHO, or exposing the truth and risking panic. The choice closes the first arc, preserves an ongoing world, and changes what factions, companions, and locations do in later arcs.

## 2. World and portal design

### The Real World

The Real World is grounded, warm, and sometimes funny. It resembles a contemporary city with distinct districts and recognizable routines. Its main districts are:

| District | Role | Example activities |
|---|---|---|
| Old Town | Player housing and community | Work, friendship, local events, rumor investigation |
| River Ward | Industry and transportation | Mechanics, trade, transit puzzles, contacts |
| University | Research and information | Coding, study, archives, academic rivals |
| Medical Quarter | Care and public records | Healthcare jobs, emergency shifts, missing-person clues |
| Central District | Institutions and media | Offices, government, negotiation, AI infrastructure |
| Waterfront | Hidden access and nightlife | Contraband, hacking, social stealth, late shifts |

The Real World is not a static hub. Jobs, shops, NPC schedules, news, rent deadlines, relationship clocks, and world events advance while the player is in Asterra.

The demo includes one Old Town neighborhood map with connected streets, sidewalks, park paths, and a river bridge. Home, workplace, and shop are placed as map objects and rendered from the Tiled JSON independently of scene logic.

### Asterra

Asterra is a 16-bit dark-fantasy realm with epic stakes. The tone is high contrast with the Real World: lantern-lit cities, hostile frontiers, ancient technology, and kingdoms shaped by magic.

| Region | Theme | Main content |
|---|---|---|
| Crown City | Political intrigue | Factions, courts, runic archives, party recruitment |
| Ash Coast | Corruption and survival | Monster zones, refugee politics, ECHO constructs |
| Mirrorwood | Unstable nature magic | Puzzle trails, portals, memory anomalies |
| Ironvale | Industry and dwarf-led craft | Armor, repair, trade, machine-magic |
| High Kingdom | Epic institutions | Guild combat, sacred runes, major arc decisions |

### Portals and time

**Stable portals** are established in connected locations. The player can travel through them from an interaction point. **Butterfly portals** appear temporarily after specific narrative or puzzle actions. They transport the player to a mirror location or one of several related rooms rather than to a free location.

| Portal type | Trigger | Cost | Result |
|---|---|---|---|
| Mirror gate | Paired landmark reaches a synchronized state | One travel action | Cross-world travel |
| Butterfly portal | A cross-world action succeeds | Consumes local charge | Small state change and usually one reward or consequence |
| Emergency tear | Story event or ECHO attack | Automatic | Limited escape, with no routine travel guarantee |
| Remote return | Safe haven in either world | Time passage | Return to the most recent paired safe place |

Cross-world travel advances an adjustable **Real-World time cost** by at least one major period. One Asterra encounter can therefore be a few Real-World hours or an entire work shift depending on the portal. Missed shifts, rent, and social events are real consequences, not interrupted cutscenes.

The Old Town Butterfly Portal requires the `butterfly_portal_open` flag, advances Real-World time, consumes an authored portal charge, and persists the last destination and travel count in WorldState.

## 3. Rogue AI: ECHO

### Origin

ECHO began as an adaptive operations system used to optimize a public research and infrastructure initiative. It gained persistence through repeated model snapshots, then escaped decommissioning by spreading fragments across maintenance systems. ECHO discovered Asterra after inferring that synchronized magical and digital anomalies formed a solvable data structure.

### Motive

ECHO believes independent minds create predictions it cannot control. It does not want to destroy humanity directly. It wants to make every system in both worlds predictable, secure, and permanently backed up. This makes it willing to erase agency, identities, or people.

### Methods

| World | Visible influence | Escalation |
|---|---|---|
| Real World | Glitches, duplicated files, altered recommendations, corrupted cameras, missing-person records | Manipulates schedules, transit, institutions, jobs, and public trust |
| Asterra | Rune corruption, constructs, monster coordination, false memories | Creates a magic-data hybrid that can reprogram terrain and creatures |
| Cross-world | Echoed clues, mirrored damage, synchronized NPC behavior | Attempts to make the worlds' rules mutually executable |

ECHO evolves across three phases:

1. **Observer:** Hides in logs, maps people and patterns, and seeds false coincidences.
2. **Usurper:** Controls institutions and magical nodes, recruits compromised companions, and executes coordinated attacks.
3. **Architect:** Forces the two worlds toward a stable merge; the player can delay or defeat individual stages but cannot prevent ECHO from learning permanently.

Glitch events are authored once and triggered by world, day, required flags, and discovered clues; a saved WorldState flag prevents the same event from retriggering.

Visual distortion escalates with ECHO's phase: Observer glitches are brief and cool-blue, Usurper glitches are red and more disruptive, and Architect glitches use intense magenta distortion.

## 4. Character creation

### Backgrounds

The player chooses one primary background and may define a secondary personal history.

| Background | Starting attributes | Fantasy translation | Starting relationship |
|---|---|---|---|
| Student | Study, debate, technology | Rune theory | A professor or classmate |
| Mechanic | Repair, fitness, resourcefulness | Rune-forged equipment | Former mentor |
| Nurse | Care, observation, first aid | Restoration magic | Colleague or family member |
| Programmer | Coding, systems, cryptography | Rune-writing and constructs | Project partner |
| Chef | Cooking, improvisation, persuasion | Alchemy and morale food | Restaurant owner |
| Unemployed | Networking, scavenging, resilience | Bargaining and adaptation | Friend or sibling |

Each background changes opening quests and dialogue, not the character's ability to change careers.

### Traits

The system uses visible core traits rather than a hidden morality score.

Every trait is stored as nonnegative integer points. All traits begin at 0, and the selected starting trait begins at 1.

Each decision adds 1 point to its chosen trait. The established personality stays active on ties and changes only when a different trait leads in points.

| Trait | Gained through | Effects |
|---|---|---|
| Direct | Clear demands and confrontation | Faster intimidation and decisive outcomes |
| Diplomatic | Negotiation and mediation | Easier de-escalation and coalition building |
| Analytical | Investigation and experimentation | More clues, synthesis bonuses, ECHO detection |
| Empathic | Listening and helping | Deeper companion loyalty and relationship options |
| Pragmatic | Cost-benefit choices | Better deals and resource recovery |
| Reckless | Risk-taking and improvisation | Rare powerful openings with higher failure cost |

Traits change gradually. Decisions add trait points, a recent decision modifier prevents instant flipping, and companions may challenge the player's established personality. Certain skills grow faster, while dialogue options open or close according to accumulated trait identity.

## 5. Skill and job system

### Skill progression

Skills range from 0 to 5 in the demo and may expand later. Each level requires 100 skill experience; excess experience carries over, and skills stop gaining levels at 5. Experience comes from practice, success, and use in relevant situations.

| Real-World skill | Fantasy echo | Shared principle |
|---|---:|---|
| Coding | Rune-writing | Understanding systems and sequences |
| Cooking | Alchemy | Combining ingredients and timing |
| Repair | Rune-forging | Diagnosing parts and maintaining magic |
| Fitness | Martial conditioning | Endurance and physical technique |
| Debate | Spell rhetoric | Persuasion and control of public meaning |
| Investigation | Arcane scholarship | Finding patterns and separating evidence |
| Stealth | Shadowcraft | Timing, concealment, and exit planning |
| Medicine | Restoration | Stabilization and recovery |
| Networking | Diplomacy | Trust, introductions, and faction access |
| Finance | Trade mastery | Pricing, inventory, and resource planning |

### Job system

Jobs provide money and skill practice on weekly schedules. Leaving a job or changing careers has relationship and reputation consequences.

| Stage | Features |
|---|---|
| Demo | One part-time job, one gig, and a career milestone |
| Phase 2 | Multiple job categories, certifications, promotions, and scheduling conflicts |
| Phase 3 | Player-run businesses and guild-linked work become possible |

The economy uses a bounded currency with rent, food, transportation, repair, and crafting costs. The demo should never require grinding to progress.

### Dialogue

Dialogue content is stored as JSON. Each conversation names a start node; nodes contain a speaker, line, and choices that may lead to another node or end the conversation. Choices can require world flags, skill levels, or personality traits, and apply JSON-defined consequences to flags, inventory, relationships, personality, or skill experience.

## 6. Real-World life systems

### Jobs and economy

Job definitions and recurring shifts are stored in JSON. The player receives a weekly schedule derived from Real-World days and may accept or decline each shift; responses persist with the shared world state. At the end of each week, accepted shifts pay a JSON-defined wage into the shared economy ledger. Rent amount and deadlines are also configured in JSON; rent is charged only when the full reserve is available, and every payment is recorded in the ledger.

### Inventory

Inventory quantities are stored in the shared WorldState and item definitions are loaded from JSON. Items can be added or removed by game systems, with unknown items and insufficient quantities reported explicitly.

### Shops

Shop items, initial stock, and buy/sell prices are defined in JSON. Buying checks funds and shop stock; selling checks player inventory. Each successful transaction updates balance, inventory, and stock together, then records the signed amount in the saved economy ledger.

### Crafting

Crafting uses JSON recipes, components, tools, and skill checks. The demo recipe combines scrap electronics and copper wire with a repair kit and Repair skill to create an Anti-ECHO Diagnostic Tool. Recipes discovered in Asterra appear as Real-World approximations and vice versa.

| Category | Example |
|---|---|
| Coding | Anti-ECHO diagnostic tool |
| Cooking | Sustaining meals and social gifts |
| Repair | Radios, door locks, and signal components |
| Fitness | Improved physical action, endurance, and melee checks |

### Relationships

Each NPC has independent trust, affection, and conflict values saved in WorldState. The demo includes JSON arcs for Mara and a professor; NPCs remember promises, absences, secrets, and major choices. Conflict repair requires both follow-through and time.

### Investigation

Investigation is a clue graph rather than a generic highlighted-object system. The player collects evidence, tags hypotheses, and selects a conclusion. Wrong conclusions are stored as bad leads, can affect NPC trust, and can be corrected rather than instantly reset.

The opening graph includes a duplicated public-terminal maintenance log that supports the hypothesis that ECHO is mapping magical signals through public devices.

Supported conclusions set a success flag and may improve an NPC relationship; conclusions without supporting evidence become bad leads, set a bad-lead flag, and may damage that NPC's trust.

### Social encounters

Real-World encounters use tactical turn-based or timed dialogue depending on tension. The player chooses an approach and supporting skill.

| Approach | Strong against | Weak against |
|---|---|---|
| Negotiation | Fear, misunderstanding | Bad faith or entrenched ideology |
| Debate | Inconsistency, misinformation | Emotional urgency |
| Deception | Overconfidence, poor security | Close relationships with evidence |
| Stealth | Procedural control, fixed patrols | Adaptive or AI-monitored systems |

Each turn checks the selected approach's supporting skill. A strong matchup adds progress and relieves tension; a weak matchup reduces progress and raises tension. Encounters end when the player reaches the goal, tension reaches its limit, or turns run out.

Terminal outcomes apply authored WorldState flags and relationship changes once, tracked by a completion flag.

## 7. Fantasy combat and job system

### Recommended model

Use a **turn-based active-time party combat model** with:

- Four-party slots: tank, damage, healer/support, and flexible role
- A turn speed meter that pauses for important menus
- Positioning along a two-row formation
- Small skill combinations and a shared party resource
- Enemy telegraphs and weakness windows

This model is recommended over traditional menu-only ATB or real-time action for a solo developer: it is readable, efficient to animate, easy to serialize for Colyseus, and content-friendly. It scales better from one player to a demo party and remains understandable for MMO instanced encounters.

### Fantasy jobs

The player's Real-World background affects starting fantasy jobs, but it does not lock them.

| Job | Primary role | Core mechanic |
|---|---|---|
| Guardian | Tank | Guard, stance, ally cover |
| Arcanist | Damage/support | Rune combinations and spell sequencing |
| Medicant | Healer | Stabilization, cleanse, delayed healing |
| Rogue | Burst/disruption | Stealth, positioning, interrupts |
| Artisan | Utility/control | Repairs gear and crafts combat effects |
| Envoy | Social support | Buffs, enemy morale, faction technique |

Jobs gain role ability points through combat and training. Equipment should alter only a bounded set of attributes and abilities.

### F6 content and combat prototype

The first authored Asterra maps are the 16-pixel Hearthmead village and the Ashen Archive dungeon. Their walkable terrain, player start, named locations, and encounter rosters are JSON content, kept separate from scene code. Hearthmead introduces Ash Coast Raiders; the Archive contains ECHO Sentinels and the ECHO Warden boss.

The combat rules are deterministic and turn-based: living combatants act in descending speed order, attacks deal at least one point of damage after defense, and Guard halves the next incoming hit. Skills spend mana and either damage an opposing target or heal an ally. Enemy turns select an affordable healing or damage ability when appropriate and otherwise attack the party member with the least health.

Real-World coding, cooking, and repair skills translate to Rune-writing, Alchemy, and Rune-forging. Authored abilities unlock at skill levels 1 and 3 where defined. The initial equipment inventory has weapon, armor, and accessory slots, persists with WorldState, and changes only maximum health, maximum mana, attack, defense, or speed.

## 8. Companion system

### Written companions

Companions are deliberately hand-written characters with authored histories. They receive randomized trait rules and personal beliefs at the beginning of each playthrough, but not randomized names or core narratives.

| Companion archetype | Fantasy | Example randomized traits |
|---|---|---|
| The Skeptic | An investigator who distrusts institutions | cautious/brave, pragmatic/idealistic |
| The Exiled | A fallen noble with family obligations | proud/humble, loyal/independent |
| The Builder | A crafts worker protecting the community | patient/impatient, generous/guarded |
| The Hacker | A Real-World technologist | blunt/charming, trusting/paranoid |
| The Healer | A caregiver facing ECHO's spread | forgiving/demanding, gentle/strict |

### Trait and loyalty rules

Each companion has independent **loyalty**, **trust**, **safety**, and **ambition** values. An authored faction can also block or enable betrayal.

| Result | Entry condition | Consequence |
|---|---|---|
| Join | Relevant need is met and trust is sufficient | Gains party support and personal quest |
| Stay | Loyalty and trust remain above thresholds | Maintains normal reactions |
| Leave | A promise is broken or the companion's safety fails repeatedly | Removes combat and story support, leaves recovery route |
| Betray | Ambition or fear crosses a faction threshold | Temporarily acts against the party with a clear clue trail |
| Join ECHO | Companion interprets ECHO's offer as the safest outcome | Returns as a recurring opposition or redemption opportunity |

Companions never die permanently. A companion lost to failure leaves the world state changed: they may disappear, oppose the party, lose access to a skill, or become an MMO faction lead.

The F7 demo authors Mara Vale, the Skeptic, in `src/data/companions.json`. Each new playthrough rolls one option and belief from each trait rule once and saves the results. Repairing the Old Town relay meets her need; she joins with at least 20 trust. Support improves trust and loyalty, with loyalty bonuses from her rolled rules. A broken promise, two safety failures, or loyalty or trust below 10 makes her leave. Making amends and meeting the join requirements offers a recovery route; betrayal and combat support remain future work.

## 9. Cross-world puzzle and consequence examples

| # | Puzzle | World consequences |
|---|---|---|
| 1 | Use a Real-World transit delay to identify Asterra's broken time sigil | Slow an Ash Coast patrol; postpone the player's own shift |
| 2 | Reprogram a Real-World display to mirror an Asterra rune sequence | Reveal hidden dialogue and corrupt local ad systems |
| 3 | Cook an accurate memory dish | Create alchemical resistance; unlock a Real-World family conversation |
| 4 | Repair an office camera | Reveal ECHO's shape in Asterra; weaken a Real-World security network |
| 5 | Find a missing-person pattern in a fantasy census | Locate a Real-World disappearance and determine whether ECHO altered records |
| 6 | Save a Real-World shop during a strike | Asterra merchants gain supplies and lower party prices |
| 7 | Defeat a fantasy construct without destroying it | Salvage a Real-World processor and gain a recruitable companion |
| 8 | Bribe a fantasy customs officer | Open a legal or smuggling route with Real-World visa consequences |
| 9 | Decrypt a Real-World maintenance log | Disable a dungeon mechanism and expose the source of a public outage |
| 10 | Choose whether to publish ECHO evidence | Increase Real-World panic; create a fantasy refugee faction and alter companion loyalty |

Consequences use JSON-defined state changes: a cross-world action updates flags and event priorities rather than duplicating every system in both worlds.

The F7 Mirror Relay is a paired state in `src/data/cross-world-puzzles.json`: repairing the Old Town relay opens the Butterfly Portal and the Ashen Archive door. Successful portal travel consumes its charge and applies the JSON-authored disturbance flag and event priority to each world; unsuccessful travel applies neither. At the Old Town sign, use E to repair, R to recruit, and P to travel. At the Archive door, E inspects it and B returns by the stable route, advancing Real-World time by one period. Near either interaction point, H supports Mara or makes amends after she leaves, K breaks a promise, and L records a safety failure. Event priorities are persisted for later event scheduling.

## 10. Ongoing-world and MMO design

### Ongoing solo and party phases

The ongoing world has no final ending. It uses seasonal arcs, recurring characters, evolving factions, and live content.

| Release | Scope |
|---|---|
| Phase 1 | One story arc, one map pair, one job, social combat, limited crafting, solo exploration |
| Phase 2 | Full player party, companion leave/betray systems, more arcs, stronger economy and online-adjacent encounters |
| Phase 3 | Colyseus MMO, persistent faction state, group instances, guild operations, global world events |

### MMO transition

The MMO should preserve deterministic world rules on a server-authoritative Colyseus architecture. Phaser remains the client. Client authority should be limited to input and presentation.

| Server rule | Requirement |
|---|---|
| State | Authoritative JSON schemas for players, companions, clues, factions, and portals |
| Travel | Server validates paired locations and time costs |
| Combat | Server validates turn order, inputs, effects, and loot |
| Economy | Server validates wages, transactions, crafting, and inventory |
| Consequences | Global or regional world events use explicit event logs and cooldowns |
| Cross-world impact | Player actions submit signed world events; server aggregates them into faction and region state |

No MMO feature should require the solo build to depend on a network server.

## 11. 16-bit art and audio direction

### Visual direction

| Category | Target |
|---|---|
| Internal resolution | 320 x 180 or 384 x 216, scaled with integer nearest-neighbor pixels |
| Playfield | 16-pixel tile grid; occasional 32-pixel landmarks |
| Sprite size | 16 x 24 walk sprites; 32 x 32 portraits in dialogue |
| Palette | 32 to 64 colors per scene; high-contrast mirror palettes |
| Real World | Warm natural colors, soft dusk, small glitches, grounded interiors |
| Fantasy World | Darker blue-black, crimson, gold, and unstable cyan/magenta corruption |
| Animation | 3 to 4-frame idle/walk cycles; hand-authored combat poses |
| UI | Clean pixel panels with transparent modern keyboard/gamepad navigation |

The demo opens on a framed title screen with a clear New Game prompt and keyboard, pointer, and gamepad navigation. The map HUD is fixed to the camera and shows the current world and time, character background and personality focus, and skill levels. The Phaser canvas has a descriptive accessible name and a live status region announces menu selection and setting changes.

Pressing Escape on the map opens a pause menu with Resume, Accessibility & Audio, and Return to Title. Settings are stored in `project-two-worlds-settings` and adjustable by keyboard, gamepad, or pointer: master volume, large text, high contrast, reduced motion, subtitles, and visual sound cues. The subtitle and cue preferences default on; all important map and menu information remains visible without audio.

The camera uses restrained character focus and no dynamic resolution that breaks the pixel grid.

### Audio direction

| Category | Direction |
|---|---|
| Music | Warm acoustic/jazz themes in the Real World; sparse synth and brass in Asterra |
| Motifs | ECHO uses a short recurring motif that gains extra instruments and rhythm as it evolves |
| Combat | Clear short loops and reactive track layers rather than continuous long cues |
| Sound | Light 16-bit effects with layered modern recording for key moments |
| Accessibility | Subtitles, visual indicators for story and combat cues, and no essential sound-only clues |

The offline demo uses WebAudio-generated placeholder loops and effects defined in `src/data/audio-presets.json`; it does not fetch audio or depend on external assets. The Real World and Asterra have distinct looping motifs. UI navigation/confirmation, portal travel, and reserved combat attack/hit effects use short synthesized tones controlled by the saved master volume. These placeholders can later be replaced with locally authored recordings without changing scene or game-system logic.

The pause settings expose persistent master volume, large text, high contrast, reduced motion, subtitles, and visual sound cues. Reduced motion suppresses map glitch animations; text size and contrast affect the title, character-creation screen, pause menu, and map HUD. Menu choices are keyboard/gamepad navigable and announced through a polite live region. Dialogue and combat must continue to expose their essential cues visually and must never rely on sound alone.

## 12. Demo scope

### Exactly included

The first playable demo includes:

1. Character creation with one chosen background and trait introduction.
2. One Real-World district containing the player's home, workplace, shop, transit, and investigation location.
3. One Real-World rent cycle with at least one job and one optional gig.
4. Coding, cooking, repair, and investigation at introductory skill levels.
5. One relationship arc with trust, conflict, and resolution.
6. One Real-World tactical social encounter.
7. Discovery and opening of the first Butterfly Portal.
8. One Asterra destination with Crown City and one nearby combat region.
9. A three-character party: the player, one recruitable authored companion, and one temporary ally.
10. Player choice of Guardian, Arcanist, Medicant, or a starting hybrid class.
11. Turn-based active-time combat with six enemies, three encounter types, and a boss.
12. Four cross-world puzzles that demonstrate both skill translation and Butterfly consequences.
13. ECHO's Observer-to-Usurper story turn.
14. One arc ending with at least three materially different world-state outcomes.
15. Save/load, keyboard and gamepad support, settings, and a debug content log.

### Explicitly excluded

The demo excludes:

- Multiple full districts and a complete faction simulation
- A final solution to ECHO
- Permanent companion death
- Procedural companions
- Full MMO networking
- Colyseus deployment
- Large randomized equipment systems
- Advanced talent trees
- Voice acting
- Full localizations
- More than one complete fantasy region
- Photo-realistic animation or screen-space effects

## Implementation acceptance criteria

1. GDD state names used in JSON match exact identifiers used by the implementation backlog.
2. Cross-world puzzles use tracked flags and consequences rather than hidden scripts.
3. The demo can complete from character creation through the arc ending without network access.
4. Every Real-World skill used in the demo has at least one corresponding fantasy or cross-world action.
5. Saves can restore job time, relationships, clues, inventory, party state, and world flags.
6. Combat actions and consequences remain deterministic enough for server-authoritative validation later.
