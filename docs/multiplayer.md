# City rooms

In the city, choose **Play with Friends**, then **Create Room**. Share the invite
link or ten-character code. Friends choose **Join Room** in the same city.

Each room supports eight guest players. Players see each other's cars, walking
characters, names and pause status. Dispatch jobs have exclusive room-wide claims;
completion prevents another player from taking the same job in that room.
Police, traffic, story missions, interiors, money and purchases remain local.
Other players are non-colliding presence, not PvP targets. This is not a shared
authoritative simulation or an account-based multiplayer economy.

## Hosting

`api/multiplayer.js` serves WebSockets on Vercel in Sydney. The connected free
Upstash database supplies `KV_REST_API_URL` and `KV_REST_API_TOKEN` to the server.
No database credential is included in the static game. Preview and production
use separate Redis key prefixes. Never run the in-memory store in production.

Each server instance coalesces position updates into one atomic Redis operation
per active room every 150 ms. Rooms can span instances. The free database has a
500,000-command monthly limit; monitor usage before opening the game to a large
audience. No paid plan or automatic upgrade was selected during setup.

Connections automatically reconnect, including after Vercel function rotation.
A per-player resume credential retains identity and claims for a 25-second
disconnect grace period. Leaving explicitly releases claims immediately.
Rooms expire after 120 seconds without server activity. An expired room must be
created again; reconnect does not silently place friends in separate new rooms.
Changing cities or leaving the city map ends the room session. Interior players
are hidden from the outdoor world rather than appearing on shop roofs.

## Development and checks

`npm run dev` serves the game and `/api/multiplayer` locally using a shared
in-memory room store. The older `/open-map` prototype remains for compatibility.
`node --test tests/rooms.test.mjs` exercises two independent server instances,
eight-player capacity, room isolation, reconnect identity, exclusive claims,
stale claim cleanup and invalid positions. `npm test` runs the full regression
suite. Browser checks cover desktop and landscape phone room menus, two-player
movement, reconnect and leaving.
