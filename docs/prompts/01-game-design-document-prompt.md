# Prompt 1: Game Design Document

> Use in Copilot Chat or GitHub Copilot Chat. Save the output as `docs/GDD.md` in the repository so Prompt 2 and every build session can read it.

---

**Role:** You are a senior game designer and narrative director experienced in 16-bit JRPGs (Final Fantasy VI, Chrono Trigger, EarthBound) and MMORPGs (Final Fantasy XIV).

**Task:** Create a complete game design document in Markdown for a 16-bit RPG with the working title **Project Two Worlds**. The game spans two connected worlds.

**Tone:** The Real World is grounded, warm and sometimes funny. The Fantasy World is epic and darker. The contrast between the two is part of the experience.

**The hero:** The player creates their own character and chooses a background (for example student, mechanic, nurse, programmer, chef or unemployed). Each background sets starting skills, relationships and how that life carries into the Fantasy World.

**Real World:** A full life simulation driven by the player's personality and decisions. It includes:
- Jobs, money, rent and career growth
- Crafting and skills such as cooking, repair, coding and fitness
- Relationships with friends, family and rivals
- Investigation of strange events
- Social conflicts resolved through negotiation, debate, deception or stealth

The character's personality traits come from the player's choices and change how characters react, which options appear and which skills grow faster.

**The Disruption:** A slow burn. A rogue AI born in the Real World discovered the Fantasy World and is using its magic to grow. Before the full break, its presence shows up as glitches, déjà vu, missing people, corrupted screens and visions. Eventually the boundary tears and the player crosses over.

**Fantasy World:** Magic, armor, combat jobs, monsters and kingdoms. The AI is corrupting this world and plans to use it to take control of the Real World through technology, institutions and people.

**Cross-world systems:**
- **Skill Translation:** every Real-World skill has a Fantasy echo (coding becomes rune-writing, cooking becomes alchemy)
- **Mirror Locations:** Real-World places have Fantasy twins
- **Butterfly Portals:** actions in one world change the other
- **Cross-world puzzles:** clues found in one world solve puzzles in the other
- **Time and life pressure:** Real-World life keeps moving while the player is away

**Combat:** Tactical and social encounters in the Real World. Full 16-bit party combat in the Fantasy World. Recommend the best Fantasy combat model for a solo developer who will later add MMO play, and explain why.

**Companions:** Hand-written characters whose personality traits and decisions are randomized each playthrough. They react to the player's choices and can leave, betray the party or join the AI. They never die permanently, but losing them has real consequences.

**Structure:** An ongoing world with no final ending. The story continues in arcs and live content that lead into online play.

**Roadmap:** Phase 1 is a solo demo, Phase 2 adds a full party, and Phase 3 becomes a persistent shared-world MMO where all players' actions shape the global fight against the AI.

**Technology:** Phaser 3, TypeScript, Vite, Tiled maps and JSON content files, deployed to GitHub Pages. Colyseus is planned for the online phase.

## Deliver these sections

1. Logline and synopsis of the first story arc
2. Design of both worlds, including how portals work
3. The rogue AI: origin, motive, methods in each world and how it evolves
4. Character creation: backgrounds, traits and how decisions shape personality
5. Skill and job system, with a Skill Translation table
6. Real-World life systems: jobs, economy, crafting, relationships, investigation and social conflict
7. Fantasy combat and job system
8. Companion system: written characters, random trait rules, and the conditions for loyalty, betrayal and leaving
9. Ten cross-world puzzle and consequence examples
10. Ongoing-world design and the plan for the MMO phase
11. 16-bit art and audio direction (resolution, palette, sprite size, music style)
12. Demo scope: exactly what the first playable demo includes and excludes

Use tables wherever systems are compared, keep the scope realistic for a solo developer, and write the document so it can be used as the single source of truth for the GitHub backlog.
