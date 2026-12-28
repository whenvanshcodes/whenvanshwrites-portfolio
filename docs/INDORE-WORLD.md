# GALI / Indore
An original, browser-native, third-person exploration and racing game inspired by the streets of Indore. The professional portfolio is untouched. The scenic choice mounts only the game; a direct URL using `/?play=1` bypasses the entry choice.

## Playing
- WASD / arrows to walk; drag to look; Shift to sprint.
- Walk near your orange car and press F to drive or exit it.
- E interacts with the portfolio buildings or Pixel the cat.
- R opens racing; H sounds the horn; Shift uses rechargeable nitro and Space brakes.
- The minimap and Places menu mark destinations. Touch buttons appear for mobile.
- Sound is opt in and synthesized at runtime, including footsteps, engine, horn, city ambience, checkpoints and countdown.
- Solo circuit includes three AI drivers and one to three laps.
- Friends creates or joins an ephemeral room using a 7-character code; the host starts a race with 2–6 drivers.

## Technical design
The city is a procedural WebGL mesh with an original articulated avatar, colored geometry, a generated storefront atlas, chase camera, collision and local simulation. No asset CDN, third-party game models, new npm dependencies, or server game loop. Game script and scoped styles are loaded only for the scenic route. The canvas caps pixel density; animation suspends in background tabs and when a local menu pauses it. Portfolio APIs are requested on demand only when visitors enter a building.

Multiplayer uses the project's existing Supabase public URL/anon key and Realtime Broadcast/Presence on a transient room channel. No schema migrations, accounts, or persistent game records required. The deployed project must allow public Realtime channels for anonymous clients. Client snapshots are rate-limited to about 8 per second while racing, and remote cars are interpolated locally; no per-frame API calls or Vercel traffic from gameplay. Friend rooms are social races, not authoritative competitive matchmaking: presence and client scores are not cheat-proof. Room codes are invitations, not access credentials.

## Verification
`node tests/indore-city.cjs` exercises geometry, controls, brakes, nitro, collisions, camera, legal circuit checkpoints and opponent completion. For preview smoke testing: open `/?play=1`, walk, enter the car, race, check sound after clicking the Sound option, open a building, and exit back to the portfolio. Verify a friend race in two independent browser sessions against configured Supabase Realtime. Confirm the normal professional mode is unchanged.
