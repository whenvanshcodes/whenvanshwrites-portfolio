# Indore Scenic Route

The existing Scenic Route now has an original stylized miniature Indore. It is a browser-native WebGL perspective scene with no new packages, runtime asset requests, or tracking. It is not a surveyed map of Indore. The original village and rally are still accessible through **Classic village**; the independent professional route, content data, owner studio, and APIs are unchanged.

- Walk, scooter, auto-rickshaw, or city car: W/S or arrow up/down to move, A/D or arrow left/right to turn; touch arrows do the same. Focus the city first. Space brakes; Shift speeds up walking.
- Click a landmark sign, approach a doorway and use E, or select a destination and choose Open place. The actual existing room dialog is reused, including Music Village and Pixel.
- Drag the world to orbit. C toggles overview/street camera. Day/night uses the existing theme. Reset returns to the initial position.
- Includes a destination minimap, building collisions, traffic and pedestrians (decorative simulation, not a full physics system), twelve themed landmark buildings and contextual street elements.
- Reduced motion stops ambient traffic and pedestrians. Classic mode is selected on WebGL/context failure. The rendering loop suspends when the world is outside the viewport, on tab hiding, and when switching to the professional route.

## Checks
Run `node tests/indore-city.cjs` and `node --check public/indore-city.js`. To verify visually, start the normal Next.js development server, choose the scenic route, move and switch vehicles, open each portfolio room, try mobile touch controls and then open Classic village and the professional route. WebGL compatibility and performance need testing on real devices.

The standalone legacy HTML is the source of portfolio markup. After modifying it, run `node scripts/sync-next-markup.mjs`.
