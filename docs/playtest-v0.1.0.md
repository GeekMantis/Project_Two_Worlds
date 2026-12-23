# v0.1.0 Full Demo Playtest

## Environment

- Browser: Vite development build at `http://127.0.0.1:5173/Project_Two_Worlds/`
- Automated suite: Vitest
- Production build: Vite/TypeScript

## Critical defect fixed

- Asterra map creation attempted to load the Real-World tilemap and tileset even though the Asterra branch uses authored terrain rectangles. This was corrected so fantasy mode bypasses neighborhood map assets.

## Playtest path

1. Start from the title menu.
2. Choose New Game and a Student/Direct character.
3. Confirm the Old Town map renders and the HUD/interaction controls appear.
4. Repair the Mirror Relay and open the Butterfly Portal.
5. Travel to Asterra and confirm the door-open state, fantasy terrain, and HUD render.
6. Return through the stable portal and confirm the world, period, travel count, puzzle flags, and consequences persist.

## Result

Passed. The browser flow, save state, portal transition, stable return, and fantasy map rendering completed without remaining console errors during the focused playtest.
