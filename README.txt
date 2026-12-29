RECONNECT UPDATE   |   FRIENDS R2

Extract to a NEW folder. This creates a separate Worker with its own link.
Your previous server and old invites will not change. Only the host needs
to run setup. Everyone should use the new link after setup.

For short interruptions the server now resends up to 96 recent frames of
opponent input from memory on rejoin. The reconnect window is 15 seconds.
Recovery is best effort. A server restart, hibernation, a longer outage or
a browser crash can still interrupt a match. Setup automatically tests a
guest disconnect, five missed inputs and a return to play.

This targets freezes after a dropped connection. The JavaScript call stack
error is still undiagnosed. In Chrome, press Ctrl+Shift+J, open Console
settings and enable Preserve log before the match. If the error occurs,
expand the first red RangeError and capture the first few function names
and file locations. Hide private links, codes, names and credentials.

CRICKET 07   |   TWO PRIVATE 1v1 ROOMS

Only one person needs to run setup. Use an existing free Cloudflare account
or sign up at https://dash.cloudflare.com/sign-up and verify your email.
This kit includes only the multiplayer server. It does not include EA game
files, modify the public website or require you to upload game files.

WINDOWS
1. Install Node.js 24 LTS or newer from https://nodejs.org/ if needed.
2. Extract the ZIP fully into a new private folder. Double-click Start.cmd.
3. Follow Cloudflare's sign-in and authorization in the browser. Select your
   personal Free account. If prompted to register a workers.dev subdomain,
   choose an available name. No paid features or domain purchase are needed.
4. Wait for the checks. The script creates Friends-Link.txt and a shortcut
   after two simulated 1v1 rooms pass. Use Chrome or Edge for the game.
   If setup fails after deployment, re-run Start.cmd in the same folder.
   It reuses the saved address when available.

PLAY
Open the link in Friends-Link.txt. Select Play Multiplayer, type a name,
keep region and delay on Auto, then Create room. Check for "Friends R2" next
to the server location. This label comes from your own Worker. If it
appears, send the invite link to one opponent. If the invite drops the
netplay parameter, have the opponent open Friends-Link.txt's URL and
enter the room code instead. The second pair should create a separate room.
Use matching game versions and game files. Each player should own the game.

The checks test the Worker and input relay, not the game website or a
complete match. If multiplayer is hidden, the Friends label is missing, or
room creation fails, the public site may have disabled custom servers.
A private build of the client may be necessary. Do not pay for a plan to
fix that. See https://github.com/Dhaiwat10/cricket07-browser for the client.

PRIVACY AND COST
Share only the play URL with your group. Anyone with the link can use it.
The URL also goes to the game site and may appear in history or logs.
Keep .friends.json private. It contains your server's signing secret and
group key. Never send this folder or a Cloudflare login to friends.
The Worker is internet-facing. Free quotas apply, including to relayed
WebSocket traffic. Check Workers & Pages in your dashboard for usage.
To stop hosting, delete only the cricket07-... Worker created by this kit
in your Cloudflare account. Its name is in .friends.json and the play URL.

TECHNICAL NOTES
Start.cmd uses npm ci with the included lockfile. setup.mjs generates a
random Worker name, group key and ticket secret on the host machine.
It uses Wrangler to publish worker.js with one SQLite Durable Object class.
The test in check.mjs uses four WebSocket clients and disposable rooms.
To run from a terminal in this folder, use npm ci and then node setup.mjs.
The Worker is adapted from Dhaiwat Pandya's MIT-licensed server at
https://github.com/Dhaiwat10/cricket07-browser/tree/7faa180f9ea9f35e1cc7310973906a339310e7fa/server
Changes include private group paths, origin restrictions, a two-player
limit per room and the Friends marker in the lobby. See LICENSE.
