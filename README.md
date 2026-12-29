# Cricket 07 with friends

The [1v1 backup](https://github.com/Hrishaant/cric-mlpy/tree/backup/cricket07-1v1) and main keep the two-player server with reconnect support. The [original two-player version](https://github.com/Hrishaant/cric-mlpy/commit/5778306cf1588e1f9106333c54d06835e69b94dc) is also in the history. For 1v1 run Start.cmd and see README.txt. There are no EA assets or credentials here.

## 2v2 with one batter per teammate

Use this experimental branch for four people on four computers. Each side shares one in-game controller. Choose which batter belongs to each teammate. When the strike changes, the active player presses **T** once between deliveries. The small bar on the game stage shows who has control. The partner cannot take over mid-shot. The game does not report the striker to this helper, so you make the call.

| Event | Action |
| --- | --- |
| Teams and menus | A1 and B1 start in control. Put controller 1 on A and controller 2 on B. |
| Single or triple | Press T if the other batter faces the next ball. |
| Wicket | The person whose batter got out takes the replacement. Use T if needed to match the next striker. |
| End of over | Check the next striker. A single on the last ball usually leaves the same person facing. The bowling side can pass to the next bowler with T. |
| Short network drop | Wait for recovery without reloading. A permanent departure requires a fresh room. |

There is no automatic score reading, automatic bowler change, split fielding, or AI takeover. Only the active player's pad controls that team. The group should test a short match first. A full game on the public site has not been verified.

## Setup

1. The host downloads this branch as a ZIP and extracts it to a fresh folder. Use Node.js 24 or newer on Windows. Run Start-Duos.cmd and sign in to your own Cloudflare account. This publishes a separate Worker. Existing 1v1 deployments stay unchanged. The automated checks run on the server.
2. **All four players** need the duos/lobby folder from this branch. Each player opens chrome://extensions or edge://extensions, switches on Developer mode, chooses Load unpacked and selects the folder containing manifest.json. If updating, click Reload on the extension. The helper runs only on the Cricket 07 site and activates on matching Duos links. It uses the page's own multiplayer transport.
3. Send your friends only the new URL in duos/Duos-Link.txt. Keep the final **#pairs** on the URL. Never send the host's configured folder. Anyone with the URL can use the server. Each player needs the same browser build and matching game files they own.
4. Open or refresh that URL. Check for **Pairs enabled** on all four devices. If the hint is absent, stop and check the URL, helper and website compatibility. The helper cannot restore a disabled or removed multiplayer client.
5. Host creates the room and gets A1. Everyone uses the same private URL and room code. The host's teammate types [A] Sam as their name. Opponents can use [B] Pat and [B] Lee. Names without a prefix take the first open seat. Check the Friends 2v2 label and team counts. Start when both show 2/2. Keep the delay on Auto for the first test.
6. Use the table above to test handoffs, including one on each side and one after a wicket. If a browser shows a different active player or an out-of-sync warning, start a new room and capture the first console error. Redact private links and tickets.

For the original four-controller experiment use duos/Four-Pads-Link.txt without #pairs. Only the host needs the lobby helper for that mode. Try pads 1 and 3 on A and 2 and 4 on B if supported by the game. Do not mix modes in one room. To return to 1v1 use your separate 1v1 URL.

## Technical notes

The open browser port's RcNetplay exchanges all four network seats. In shared mode each local simulation sees two team pads and an extra neutral local slot for frame timing. The helper collects a sample from each seat, switches the active seat only on an agreed frame, and sends the game the same pair of pad states with a fixed 60 Hz simulation step. A handoff inserts one neutral input frame to release held buttons. All four clients must keep supplying inputs. Poor connectivity on any one of them can therefore still stall play.

Run **node --test duos/pairs.test.mjs** for the offline handoff tests. Setup also checks four seats, rejection of early starts and excess players, all 12 input paths and rejoining. Input history covers 96 recent frames per peer in memory with a 15-second rejoin window. Hibernation, restart or longer outages can still interrupt the match.

This branch was tested locally with simulated controllers and the published transport. The tests do not cover an actual match, graphics, scorekeeping or WebRTC performance. This is an experimental controller adapter for the MIT-licensed browser project. See LICENSE and README.txt for attribution.
