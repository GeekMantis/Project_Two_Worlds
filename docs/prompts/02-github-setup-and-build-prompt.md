# Prompt 2: GitHub Project Setup and Demo Build

> Use in VS Code with GitHub Copilot in **Agent mode**.
>
> Before running:
> 1. Install the GitHub CLI and sign in: `gh auth login`
> 2. Allow project board access: `gh auth refresh -s project`
> 3. Have `docs/GDD.md` (output of Prompt 1) ready to add to the repo.

---

You are my lead developer and technical project manager. We are building a 16-bit RPG demo called **Project Two Worlds** with Phaser 3, TypeScript and Vite. I am a solo developer and you will do most of the coding. The game design document is in `docs/GDD.md`. Read it before you start and treat it as the source of truth.

Work through the parts below in order. **Stop at the end of each part, summarize what you did, and wait for my approval before continuing.**

## Part A: Repository setup

1. Create a public GitHub repository named `two-worlds-rpg` with the GitHub CLI, then clone it locally.
2. Add a README with the game pitch, tech stack, how to run the game locally and a link to the playable demo.
3. Add an MIT license, a `CONTRIBUTING.md` that explains the branch and pull request workflow, and a `.gitignore` for Node.
4. Add issue templates for Epic, Feature, Task and Bug in `.github/ISSUE_TEMPLATE`, plus a pull request template with a checklist.
5. Create these labels:
   - `type:epic`, `type:feature`, `type:task`, `type:bug`
   - `area:infra`, `area:engine`, `area:data`, `area:character`, `area:real-world`, `area:disruption`, `area:fantasy`, `area:combat`, `area:companions`, `area:ui`, `area:audio`
   - `priority:P0`, `priority:P1`, `priority:P2`
   - `phase:demo`, `phase:party`, `phase:online`
6. Create milestones M0 to M8 using the names and goals in the roadmap below.
7. Create a GitHub Project board named **Two Worlds Roadmap** with the columns Backlog, Ready, In Progress, In Review and Done, plus custom fields for Milestone, Priority and Estimate.

## Part B: Backlog

Create the backlog as a hierarchy: **Epic → Feature → Task**. Use sub-issues to link each Feature to its Epic and each Task to its Feature. If sub-issues are not available, add a task list of linked issues in the parent issue body instead.

- Title format: `[EPIC] E1 Core Engine`, `[FEATURE] F1.2 Tilemap loading`, `[TASK] T1.2.1 Load the neighborhood map from Tiled`
- Every issue has a goal, a description, acceptance criteria as a checklist, dependencies, labels, a milestone and an estimate of S, M or L.
- Tasks are small enough to finish in one Copilot session (about one to four hours of work).
- Add every issue to the project board. Tasks in M0 go to Ready; everything else goes to Backlog.

### Epics and Features

| Epic | Milestone | Features |
|---|---|---|
| E0 Project Foundation | M0 | F0.1 Repository and governance; F0.2 Project scaffold with Vite, TypeScript, Phaser 3, ESLint, Prettier and Vitest; F0.3 CI with GitHub Actions and deployment to GitHub Pages |
| E1 Core Engine | M1 | F1.1 Boot, preload and title scenes; F1.2 Tilemap loading from Tiled and camera; F1.3 Player movement, collision and interaction; F1.4 Pixel-perfect scaling at 320×180 and input handling |
| E2 Data and Game State | M2 | F2.1 JSON content loaders with type definitions; F2.2 Shared WorldState that both worlds can read and change; F2.3 Save and load with localStorage; F2.4 Event bus for game events |
| E3 Character and Progression | M3 | F3.1 Character creation with 3 backgrounds and 3 starting traits; F3.2 Stats, experience and skill levels; F3.3 Personality that changes based on decisions; F3.4 HUD and pause menu |
| E4 Real-World Life Slice | M4 | F4.1 Neighborhood map with home, job site and shop; F4.2 Dialogue system with choices; F4.3 Job loop that earns money; F4.4 Inventory and one crafting recipe; F4.5 Shop; F4.6 Two NPC relationships; F4.7 One social conflict encounter (e.g. a negotiation) |
| E5 The Disruption | M5 | F5.1 Glitch events with visual effects and triggers; F5.2 One investigation clue; F5.3 Portal transition between worlds |
| E6 Fantasy World Slice | M6 | F6.1 Village and dungeon maps; F6.2 Turn-based combat; F6.3 Two enemy types and one boss; F6.4 Skill Translation from Real-World skills to Fantasy abilities; F6.5 Basic equipment |
| E7 Companions and Cross-World Systems | M7 | F7.1 One companion with randomized traits; F7.2 Loyalty and conditions for leaving the party; F7.3 One cross-world puzzle where a Real-World action opens a Fantasy-World door; F7.4 One Butterfly Portal consequence |
| E8 Polish and Demo Release | M8 | F8.1 Music and sound effects; F8.2 UI polish and accessibility settings; F8.3 Balancing and playtest fixes; F8.4 Release v0.1.0 with release notes |
| E9 Party System | phase:party | Placeholder Epic only, no Features yet |
| E10 Online Foundations (Colyseus) | phase:online | Placeholder Epic only, no Features yet |

Break each Feature into Tasks yourself, based on the design document.

### Milestones

| Milestone | Goal | Done when |
|---|---|---|
| M0 Foundation | Repository, scaffold, tests and automatic deployment | An empty game builds, tests pass and the page loads on GitHub Pages |
| M1 Core Engine | Scenes, maps, movement and camera | The player walks around a test map with collisions |
| M2 Data and State | Content loading, shared WorldState, save and load | Game state survives a page reload |
| M3 Character | Character creation, stats, skills, personality and HUD | A created character appears with stats that match the chosen background |
| M4 Real-World Slice | Neighborhood, dialogue, job, crafting, shop, relationships, one social conflict | The player can work, earn money, craft, shop and resolve one conflict |
| M5 Disruption | Glitch events, an investigation clue and the portal | The first glitch builds up to a working portal to the Fantasy World |
| M6 Fantasy Slice | Village, dungeon, combat, enemies, boss and Skill Translation | The player clears the dungeon and beats the boss with translated skills |
| M7 Companions and Cross-World | One companion, loyalty, one cross-world puzzle, one Butterfly Portal | The companion can join or leave, and a Real-World action opens a Fantasy door |
| M8 Demo Release | Audio, polish, balancing and release | v0.1.0 is live and playable start to finish in about 30–45 minutes |

### Build order and dependencies

1. M0 first: every later pull request depends on the build, tests and deployment pipeline.
2. M1 and M2 can overlap, but WorldState (F2.2) must exist before any system that crosses worlds.
3. M3 depends on M2 (stats and traits load from JSON and save in WorldState).
4. M4 depends on M1–M3. Build the dialogue system (F4.2) first; jobs, shops, relationships and conflicts all use it.
5. M5 depends on M4 (glitches are triggered by Real-World progress).
6. M6 depends on M5 for the portal and M3 for skills. Build combat (F6.2) before enemies and the boss.
7. M7 depends on M4 and M6 (companions and puzzles span both worlds).
8. M8 last. Leave at least one full playtest cycle before release.

## Part C: Development workflow

- Work on one Task at a time, in milestone order, and respect dependencies.
- For each Task, create a branch named `feature/T<number>-short-name`, implement it, write or update tests, and open a pull request that closes the issue.
- Use Conventional Commits (e.g. `feat: add tilemap loader`).
- Move the issue across the project board as work progresses.
- When a milestone is complete, tag a release (v0.0.1 for M0, and so on up to v0.1.0 for the demo) and update the README.

### Definition of done

- Every acceptance criterion in the issue is checked.
- The game builds without errors and all tests pass in GitHub Actions.
- Game logic has unit tests, and new content is in JSON rather than hard-coded.
- The change was played in the browser and works as described.
- The pull request is merged, the issue is closed and the board is updated.

## Part D: Architecture rules

- Keep game content in JSON files under `src/data`, and keep systems in separate modules under `src/systems` (stats, skills, inventory, dialogue, combat, companions, world state).
- Use one shared `WorldState` object for everything that crosses worlds.
- Keep game logic separate from Phaser scenes so it can be unit tested and later run on a Colyseus server.
- Use 16×16 pixel tiles, a 320×180 resolution and pixel-perfect scaling.
- Use free placeholder art until the final art is ready, and credit every asset in `CREDITS.md`.

**Start with Part A.**
