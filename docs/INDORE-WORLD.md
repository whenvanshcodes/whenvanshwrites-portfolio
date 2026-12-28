# GALI / Indore — city expansion
Original, procedural browser game inspired by Indore, not a 1:1 geographic or photorealistic replica. The professional portfolio remains separate. `/?play=1` launches straight into the game and offers an immediate one-lap Race Around Indore, free roam, other race modes, and a friends lobby.

## Play
- WASD / arrows to move, drag to look, F to enter or leave your vehicle.
- E talks to nearby locals, enters portfolio buildings and checks in at mission targets. Shift boosts, Space brakes, H horns.
- R opens race selection; M opens the phone; P captures an in-game photograph. Mobile uses touch controls.
- Seven playable courses: city circuit, auto grand prix, narrow-gali scooter race, midnight race, Gulawat race, personal ghost race, parking challenge. Poha Express is a timed delivery mission.
- Thirteen original local NPCs, Hindi/Indori subtitles, optional device-native Hindi speech synthesis, with different pitch/rate by character. No imitation or recording of a real meme personality. Voice availability and accent depend on browser/device.
- Eleven ordered, spatial missions: tour, poha, food trail, delivery, photo check-ins, Pixel, manuscript, startup, clean-up, dictionary, Gair. Press E at physically marked targets. Local coins, missions, discovered expressions, and personal records persist in localStorage; no leaderboard writes.
- The phone opens missions, map, garage, race menus, records, environment settings and the photo camera. Four vehicle types, paint and three avatar outfits are selectable. Night lighting, rain and festival colour atmosphere are local visual effects.

## World
A stylised seven-storey Rajwada-inspired palace, sandstone and timber façade, projected old-city lanes, Sarafa night market, 56 Dukan food street, modern Vijay Nagar, Chhatri promenade, temple square, cricket ground and Gulawat-inspired lotus pond and curved road. The eight districts are compressed fictional geography. The map uses actual game coordinates, not an external map tile service. Checkpoint racing avoids the pedestrian-only market lane. World building chunks are procedural; no borrowed game assets.

## Implementation and deployment
Native WebGL procedural geometry and a client-generated sign atlas, client-side physics, character models and audio effects. No new npm dependency, large CDN asset, or server-side game loop. Nearby chunk rendering and capped pixel density; inactive local menus and background tabs suspend animation. Audio/speech start after a visitor action. Content API loads only in a portfolio location. Game data and records stay on the device, and photography produces a download only when requested.

Multiplayer uses the existing project's Supabase Realtime Broadcast/Presence, isolated anonymous client, 2–6 drivers, code/URL invitations and local interpolated state. The default city course is shared. Channel protocol v2 allows expanded city coordinates/checkpoint count. No game database changes. The prior preview failed anonymous Realtime subscription with CHANNEL_ERROR; the connected Supabase account did not expose the portfolio project. Verify its enabled Realtime guest access and two-device race before calling multiplayer functional. Rooms are transient social games, not anti-cheat-authoritative.

## Verification
Run `node tests/indore-city.cjs`: destination uniqueness and reachability, NPC quest references, all eleven mission target lists, seven courses and every segment clear of building collisions, parking stop condition, AI opponent completion, 4 vehicles, camera, and geometry. Smoke-test Vercel preview: direct race popup, race countdown, free roam E interaction and subtitles, phone, timed delivery, maps and garage. Benchmark mobile on a physical device before making FPS claims.


## Refinement release candidate

- Physics now uses swept substeps and dynamic vehicle/traffic colliders, soft off-road speed limits, speed-sensitive steering and a shorter chase camera with wall avoidance.
- Local traffic follows closed lane loops and yields to the player and other agents. Pedestrians have persistent positions and walkway patrols; no random frame-based vehicle teleportation. NPC interactions show a world-anchored dialogue with a mission-details action; they close when the player walks away. Character faces and Rajwada plaza props have extra procedural details.
- Free-roam navigation uses a collision-checked grid for route lines. Vehicles prefer roads; pedestrians can use walkable open space. Route lines are guidance, not exact turn-by-turn routing.
- Rain changes the ambience; existing Hindi device speech remains available. Eight recordings have provisional character assignments based on voice profiles.
- Mobile target sizing and safe-area padding are improved. The renderer adapts pixel density and chunk distance to sustained frame timings; this is not a measured hardware FPS guarantee.
- Multiplayer rejects duplicate starts, validates outgoing snapshots, and ignores stale room departure callbacks.
- Verification: `node tests/indore-city.cjs` includes traffic loop, collision sweep, steering and route regression tests. Run the full Next production build, mobile/low-end physical-device QA, WebGL context and two-device Supabase race before merging or deploying. No real-world benchmark or production connection is claimed.

## Recorded voice assets

Eight ElevenLabs speech clips are supplied by the portfolio owner and compressed
as normalized 48 kbps mono MP3 files in `public/indore-voices/`. The source files
remain untouched. The manifest records source checksums and durations. No voice
audio is fetched before a mapped line is played.

The `characters` mapping uses an existing NPC ID with an entry such
as `{"clip":"163938","caption":"Exact spoken words","start":0,"end":3.2}`.
Optional start/end fields allow a multi-line recording to be segmented without
re-encoding. `scenes` is reserved for future verified narration assignments.
The owner requested provisional assignments based on voice profiles; all eight are active for explicit interactions. Spoken content has not been transcribed, so the written greetings are labelled separately and no exact subtitles are claimed. Unverified recordings are not played as ambient chatter. A single recording plays at
a time, with distance attenuation, mute, visibility and teardown cleanup, and
speech synthesis fallback on an unavailable recording. The provisional assignments are editable in the manifest; mark verifiedTranscript true only after confirming the exact caption.
