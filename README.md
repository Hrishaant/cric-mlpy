# Cricket 07 friends server

The original two-player server and the R2 reconnect update are tagged `friends-v1` and `friends-r2`. Branch `backup/cricket07-1v1` ends at R2. Run Start.cmd in a clean folder for R2. See README.txt for its instructions. No original game files are included.

## Four-controller experiment

Branch `feature/cricket07-2v2` adds an independent Worker, a host lobby helper and a test with four simulated players. All 1v1 files remain unchanged. This experiment gives one controller to each player. The lobby can pair people but cannot assign the in-game sides. The PC build still needs a real match test. Automatic strike changes, alternate overs and split bowling and fielding are not implemented by this server.

### Setup for the host

1. Extract into a fresh folder. Use Node.js 24 or newer on Windows and run Start-Duos.cmd. Authorize Cloudflare on your own account. This publishes a separate Worker with its own private link. It does not update your 1v1 server. The checks connect four synthetic players and disconnect one to test recovery.
2. In Chrome open chrome://extensions or in Edge open edge://extensions. Enable Developer mode, click Load unpacked and choose the duos/lobby folder. Only the host needs this helper. It adjusts the lobby on the project website only for generated Duos links. It has no network or storage code. To remove it, remove Friends 2v2 lobby from Extensions.
3. Open or refresh the game using the new URL in duos/Duos-Link.txt. Check for the 2v2 hint. Each player needs a matching game build and files. Share only the play URL and room code with friends. Do not share the deployed folder. Anyone with that URL can use the server.
4. Create a room. The host gets A1. Your partner can type [A] Sam as their name, and opponents can enter [B] Pat and [B] Lee. Unmarked names take the first open seat. If you have the wrong team, leave and rejoin before starting. Guests without the helper may see the original 1v1 warning. Check that the location ends with Friends 2v2. Wait for both counts to reach 2/2 and click Start 2v2 test.
5. On the game's side selection screen move controllers 1 and 3 to A and 2 and 4 to B. Verify four distinct controllers and try one over each way. If the game only accepts one controller per side, stop here. A different control scheme will be needed. A successful lobby test alone does not prove that the PC game supports two teammates.
6. If the hint, team labels or start button are missing, check that the public page still has compatible multiplayer controls. The helper cannot restore a removed multiplayer client. To return to 1v1 open your previous link.

### Scope of the tests

The server checks verify two seats per side, blocking premature starts and extra players, delivery along all 12 controller paths, and replay after a short disconnection. Recovery uses the last 96 input frames from each other player held in memory, with a 15-second rejoin window. Hibernation or restart can clear this history. The tests use WebSockets without rendering the game. They cannot certify WebRTC, the public site's current UI, game synchronization or in-game team logic.

For a local server test, run npm ci at the root and start Wrangler in duos with its own development secrets NETPLAY_SECRET and GROUP_KEY. Call verify from duos/check.mjs with the local base URL ending in /GROUP_KEY_VALUE/. Use fresh test secrets. The helper is intentionally scoped to deployed Duos URLs.

The server is adapted from Dhaiwat Pandya's MIT-licensed room server. See LICENSE and README.txt for attribution and the upstream revision.
