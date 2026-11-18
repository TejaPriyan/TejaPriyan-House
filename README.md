# TEJA PRIYAN HOUSE

A walkable low-poly pixel-art portfolio built with React, Vite and React Three Fiber.

```
npm install
npm run dev      # develop
npm test         # run unit tests
npm run lint     # run ESLint
npm run build    # deploy the dist/ folder to Vercel, Netlify or GitHub Pages
```

## Controls
- **Desktop**: `WASD` move, `Shift` run, mouse look (click canvas to lock pointer), `E` or click to interact, `Tab` opens the Discovery Journal, `Esc` closes modals.
- **Mobile**: left-half drag to move, right-half drag to look, tap `INTERACT` (or tap canvas) to interact.

## Edit your content
Everything is in `src/config/portfolio.js`: name, about, skills, projects (GitHub / live demo URLs; empty ones hide their button), resume sections, contact links, colors and the discovery list. Progress is saved in `localStorage`; use `RESET` in the top-right to clear it.

## How it works
- `src/world/layout.js` & `src/world/props.js`: walls, yard colliders, furniture, decorative props and interactables as plain data (`act` makes an object interactable, `solid` makes it a collider, `discovery` unlocks a discovery) plus player collision helpers.
- `src/components/World.jsx`: renders procedural low-poly geometry, animated canvas screens, campfire, pond and GLB models (`public/models/`).
- `src/components/Player.jsx` & `src/components/TouchControls.js`: first-person movement with acceleration, wall sliding, head bob, nearest-object detection and canvas-scoped mobile multi-touch controls.
- `src/ui/UI.jsx` & `src/store.js`: loading screen, HUD, minimap, discovery journal, typewriter modals, discovery banners, Web Audio synth SFX and saving.

## Future ideas
Ambient music tracks, cinematic camera transitions, dedicated Project Archive room.
