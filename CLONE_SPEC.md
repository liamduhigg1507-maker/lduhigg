# CLONE_SPEC: functional spec for an online chess platform

Behaviour studied: chess.com, 2026-12-22. Written for a clean-room build.

## 0. Read this first

### 0.1 Your product must be its own thing
This spec describes behaviour only. Build with your own name, logo, domain, colours,
layout, piece art, sounds, bot characters, lesson content, puzzles and wording.
Labels here are plain descriptions, not text to copy. Do not use the studied site's
name, pawn logo, bot personalities, league or award art, or its puzzle and lesson content.
Chess rules, FEN, PGN and Glicko are open standards.

### 0.2 How it was studied, and the limits
- **REA was not available** in this environment (no command, skill or tool by that name).
  There was no binary analysis, so there are **no function names or addresses** to cite.
  Evidence is captured HTTP responses, public listings and help-centre articles.
- **The web app was never seen running.** All 9 pages tried returned HTTP 403 and a
  bot check [C1]. This was not bypassed.
- The public API refused monthly game archives with a 403 block notice [C2]. Requests to
  archives stopped there. No account was created. No live game was played.
- Help-centre pages also returned 403 [C3]. They were read **through search-engine
  summaries, not directly**, so wording and numbers can be out of date or misreported.

### 0.3 Status tags
| Tag | Meaning |
|---|---|
| **OBS** | Observed directly in a captured response |
| **INF** | Worked out from captured data; the reasoning is given |
| **DOC** | Stated by the site's help centre or store listing, read second-hand. **Not observed.** Treat as unconfirmed until tested |
| **UNKNOWN** | No usable evidence, or sources conflict |
| **DESIGN** | A suggestion for your build. Not a claim about the studied site |

`[H8584509]` means `support.chess.com/en/articles/8584509`. `[Cn]` and `[Sn]` are in section 15.

## 1. Feature map
| Area | Features | Status and evidence |
|---|---|---|
| Live play | Bullet, blitz, rapid, custom time, rated or unrated | DOC [H8584509, H8609779] |
| Daily play | Correspondence, days per move | OBS [C6]; DOC [H8588171] |
| Bots | 100+ characters plus a plain engine, strength 250 to 3200 | DOC [H8614091, S1] |
| Coach play | Guided game with hint and undo | DOC [H10877257] |
| Variants | Chess960, bughouse, three-check | OBS as leaderboard keys [C12] |
| Variants | Crazyhouse, king of the hill, 4-player | DOC [H8614995, H8594498, H8614233] |
| Variants | Fog of war and others | UNKNOWN |
| Puzzles | Rated, timed rush, survival, head-to-head battle, daily puzzle | OBS in part [C5, C11, C12]; DOC [H8608686] |
| Learning | Lessons, courses, practice, endgames, openings | DOC [H8609703, H8724749, H8708978] |
| Analysis | Free board, engine lines, full game review | DOC [H8583825, H8584089] |
| Competition | Arena, Swiss, daily tournaments, weekly leagues, leaderboards | OBS in part [C9, C12]; DOC |
| Community | Clubs, team matches, vote chess, friends, messages, forums, blogs | OBS in part [C8, C10]; DOC |
| Watch | Top games, friends' games, events, streamers | OBS for streamers [C13]; DOC [H8705875, H8709013] |
| Accounts | Free and paid tiers | OBS `basic`/`premium` [C4, C10]; DOC [H8562418] |
| Mobile | iOS and Android apps, offline bot play, widgets | OBS listing [S1]; DOC [H12504485] |

## 2. Screens
Exact layout is **UNKNOWN** for every screen [C1]. Contents below are DOC unless tagged.

| Screen | Contents | Evidence |
|---|---|---|
| Global navigation | Left menu; settings cog and messages icon at bottom left; notification bell | H8615285, H8614138, H8724649 |
| Play | Time control picker, custom challenge, play a friend, bots, coach, tournaments; tabs for games and players | H8609779, H8705875 |
| Live game | Board, two clocks, connection bars, move list, chat tab, draw and resign actions | H8652311, H8609218 |
| Game over | Result pop-up offering rematch, new game or review | H10328363 |
| Bots | Bot list, help mode, strength, clock option | H8614091 |
| Puzzles | Rated, rush, battle, custom themes, daily | H8608686 |
| Learn | Lesson library filtered by level, theme and instructor | H8609703 |
| Practice | Openings, endgames, master games, custom position | H8724749 |
| Analysis | Board, evaluation bar, engine lines, FEN and PGN input, collections | H8583825, H8609806 |
| Game history | Tabs: all, favourites, live, daily, bot, coach; search filters | H8598090 |
| Tournaments | Lists, detail, standings, rounds and groups | C9, H8608949 |
| Clubs | Home, members, matches, chat, admin tools | C8, H8724719 |
| Events | Current, upcoming and past events; games by round | H8709013 |
| Profile | Name, title, avatar, country, join date, last online, followers, league | **OBS** C4 |
| Stats | Rating, best, win/loss/draw per mode | **OBS** C5 |
| Messages | Inbox and chat, including group chat | H8609673, H8614138 |
| Settings | Board and pieces, gameplay, interface, social, notifications, account | H8615285 |
| Membership | Plan comparison, 7-day trial | H8594490 |

### 2.1 URL patterns (OBS, seen as links inside API responses)
Live game `/game/live/{id}`, daily game `/game/daily/{id}`, member `/member/{name}`,
club `/club/{slug}`, club match `/club/matches/{id}` and `/club/matches/live/{id}`,
tournament `/tournament/{slug}`, opening `/openings/{slug}`, daily puzzle
`/daily/{YYYY-MM-DD}` [C4 to C11]. Live IDs appear both as integers and as UUIDs [C5, C7].

## 3. Chess rules engine

| ID | Requirement | Status |
|---|---|---|
| R1 | Full standard rules: castling, en passant, promotion, check, mate, stalemate | DESIGN; open rules |
| R2 | Position stored as six-field FEN | OBS [C6, C11] |
| R3 | Threefold repetition ends the game **automatically**; repeats need not be consecutive | DOC [H8573042, H8572743] |
| R4 | 50-move rule ends the game **automatically** | DOC [H8572743] |
| R5 | Insufficient material is a draw | OBS result code [C9]; DOC [H8705277] |
| R6 | Live exception to R5: play continues if the side to move can mate next move | DOC [H8572743] |
| R7 | Flag fall loses, unless the opponent cannot mate, then draw | DOC [H8557986] |
| R8 | King and two knights against a side that still has another piece: flag fall loses | DOC [H8557986] |
| R9 | Fivefold repetition, 75-move rule, dead positions | UNKNOWN; R3 and R4 make the first two unreachable |

**Variants**
- Three-check: third check wins. A double check counts once. DOC [H8588462]
- King of the hill: king reaching d4, d5, e4 or e5 wins at once. DOC [H8594498]
- Crazyhouse: captured pieces change colour and go to a bank. A turn may be a drop.
  Drops may block check or give mate. A captured promoted piece returns as a pawn. DOC [H8614995]
- Bughouse: two boards, teams of two on opposite colours; captures pass to the partner;
  no pawn drops on ranks 1 or 8; either board ending ends the match. DOC [H8615092]
- 4-player: free-for-all and teams, rated with Glicko-2. DOC [H8724787]. Scoring: UNKNOWN.

## 4. Time controls and clocks

- **T1** Stored as text: `base` or `base+increment` in seconds for live (`60+1`, `300+2`);
  `1/seconds` per move for daily (`1/86400`, `1/259200`, `1/604800`).
  OBS for increment and daily forms [C6, C7, C9, C10]; the bare `base` form is DESIGN.
- **T2** Speed class uses estimated length = base + 40 x increment. Bullet is under 3 min,
  blitz 3 to under 10 min, rapid 10 min or more. DOC [H8584509]. `300+2` is `blitz`: OBS [C10].
  Which side exactly 3:00 falls on: UNKNOWN (DESIGN: blitz).
- **T3** Users can enter a custom base and increment. DOC [H8609779]. Allowed range: UNKNOWN.
- **T4** Clock is kept to 0.1 s and written after each move. OBS [C7].
- **T5** In a `60+1` game both first moves show 61.0 s left. INF from one game [C7]:
  the first move costs no time and still earns the increment.
- **T6** Daily deadline = last activity + time per move. OBS: 259,200 s apart, matching `1/259200` [C6].
- **T7** Lag forgiveness adjusts clocks for network delay. DOC [H8615369]. Formula and cap: UNKNOWN.

## 5. State machines

### 5.1 Matchmaking
`Idle -> Seeking -> Matched -> Game`, with `Seeking -> Idle` on cancel.
- Same time control only. Starts near +/-25 rating points, then +/-50, then wider. DOC [H8639319]
- Default limit +/-200 below 2500 (bullet, blitz) or 2000 (rapid). DOC [H8639319]
- Users can set outgoing and incoming rating ranges. DOC [H8614003]
- Blocked users are never matched. DOC [H8609264]
- Widening interval, colour choice, repeat-opponent rule, seek timeout: UNKNOWN.
  DESIGN: widen every 3 s; give White to whoever has had it less.

### 5.2 Challenge
`Draft -> Sent -> Accepted | Declined | Expired | Cancelled`
- Fields: opponent, variant, time control, rated flag, rating range. DOC [H8609779]
- A live challenge lapses after a few minutes; a daily one stays open. DOC [H8588467]. Exact time: UNKNOWN.
- Unrated challenges can be shared by link. DOC [H8598418]

### 5.3 Live game
```
Created -> AwaitingFirstMove -> InProgress -> Finished
              |                    ^   |
              v                    |   v
           Aborted              Disconnected -> Abandoned (Finished)
```
| Trigger | Effect | Status |
|---|---|---|
| No first move in 15 s (bullet), 20 s (blitz), 60 s (rapid) | Abort, no rating change | DOC [H8609759] |
| Same, but player has a history of aborts or stalling | May be an abandonment loss | DOC [H8609759] |
| One player disconnects | Timer = 10% of base + 40 x increment, held between 30 s and 3 min; runs only on that player's turn | DOC [H8593801] |
| Disconnected in a lost position (about -3.5 or worse) | Timer is 15 s | DOC [H8593801] |
| Both disconnect | 15 s, then abort with no rating change | DOC [H8593801] |
| Over half the main time on one move, in the first 10 moves | May count as abandonment | DOC [H8593801] |
| Clock hits zero while disconnected | Loss on time | DOC [H8615100] |
| Scheduled server restart | Banner 40 min ahead; live games aborted; daily unaffected | DOC [H8609617] |
| Draw offer | Offer, accept, decline exist | DOC [H12872404] |
| Draw offer limits and expiry | | UNKNOWN |
| Takeback | Never in live | DOC [H8594400] |
| Rematch | Offer, accept, decline after the game | DOC [H12872404] |

DESIGN: the server owns moves, clocks and results. A draw offer lapses when the opponent moves.

### 5.4 Premove
`None -> Queued -> Played | Discarded`
- Plays automatically when the turn arrives. Right-click or tap the piece to cancel. DOC [H8562432]
- Several queued at once, time cost, and illegal premoves: UNKNOWN. DESIGN: drop the queue if illegal.

### 5.5 Promotion and move confirmation
- Picker by default. Auto-queen skips it; holding Alt brings it back for one move. DOC [H8614542]
- Move confirmation has separate live and daily toggles. DOC [H8609803]

### 5.6 Daily game
`Challenge -> InProgress <-> Paused (vacation) -> Finished`
- Conditional moves can be set ahead and do not end vacation. DOC [H8583943]
- Making any daily move ends vacation in all daily games. DOC [H8583943]
- Each vacation costs at least one day. Stored cap: 15 days free, 30 paid (2026 rules). DOC [H8583943]
- Paid members are paused automatically under 90 min left; checked hourly. DOC [H8583943]
- A win on time can be claimed by hand; it is forced after 60 days. DOC [H8705363]
- Takebacks only if unrated and enabled. DOC [H8594400]
- Vacation earning rate: UNKNOWN.

### 5.7 Puzzle attempt
`Loaded -> Solving -> (correct, reply played, Solving)* -> Solved | Failed -> Review`
- A wrong move or a hint is a fail for rating, even after earlier correct moves. DOC [H12488563]
- Moves are checked against a stored solution line. OBS: puzzle has start FEN and PGN line [C11]
- Handling of other equally good moves: UNKNOWN. DESIGN: accept any mate in the final position.

### 5.8 Puzzle rush and battle
`Ready -> Running -> Ended (time out or 3 mistakes) -> Summary`
- Modes: 3 min, 5 min, survival with no clock. All end on three misses. No effect on puzzle rating. DOC [H8608686]
- Score and attempts are stored separately, best and daily. OBS: 123 of 126 [C5], i.e. three misses (INF).
- Battle: 3 min, two players, most correct wins, fewer mistakes breaks ties. DOC [H8708930]
- Difficulty ramp: UNKNOWN.

### 5.9 Tournament
`Registration -> InProgress(round n) -> Finished`. Player: `active | eliminated | withdrew | removed`.
OBS for `finished` and all four player states [C9]. Other tournament state values: UNKNOWN.

## 6. Results and ratings

### 6.1 Result codes
Each side has its own code. OBS [C9, C10]: `win`, `checkmated`, `resigned`, `timeout`,
`agreed`, `repetition`, `stalemate`, `insufficient`, `lose` (club-level result).
Codes for abandonment, 50-move, timeout with insufficient material and variant losses exist
in some form but were not captured: UNKNOWN. DESIGN: define your own codes for each.

### 6.2 Rating
- Glicko with a rating deviation (RD). DOC [H8566476]. RD per mode: OBS, 29 to 230 [C5].
- Separate ratings: daily, daily 960, rapid, blitz, bullet, plus puzzles. OBS [C5].
- New live mode starts from the nearest speed already played, else the sign-up skill level
  (400 and 800 are given as examples). Live and daily never mix. DOC [H8566476].
- RD grows with inactivity. DOC [H8566476]. Constants, floors and caps: UNKNOWN.
  DESIGN: published Glicko-1, RD 350 start, 30 floor.
- Each mode keeps last (rating, date, RD), best (rating, date, game) and record (W/L/D).
  Daily adds average time per move and timeout percent. OBS [C5].
- Cheater's recent rated opponents may get points back, up to a limit. DOC [H8588324].

## 7. Puzzles, learning, bots, analysis

**Puzzles.** Glicko rated; a puzzle's own rating locks after a set period. DOC [H8602396].
A points path has eight tiers of 20 levels, with daily and streak bonuses. DOC [H9681952].
The daily puzzle uses hearts lost to wrong moves and hints. DOC [H8708990]. Hearts at start: UNKNOWN.
Daily puzzle record: title, URL, publish time, FEN, PGN, image. Published 08:00 UTC, which is
midnight US Pacific. OBS, one sample [C11].

**Lessons.** Filter by level, theme, instructor. DOC [H8609703].
**Endgames.** Challenge (five positions, timed, leaderboard), practice, learn. DOC [H8708978].
**Practice.** Play a chosen line or a FEN against a bot. DOC [H8724749].
**Master games.** Search by opening, player, result, rating, year, length or exact FEN. DOC [H8708939].

**Bots.** Always unrated. DOC [H8614091]. Four help modes: none, light, full, custom.
Aids: hints, takebacks, threat marks, suggestion arrows, evaluation bar, bot chat. DOC [H8614091].
Wins earn 1 to 3 stars-style rewards. Sources conflict on whether that depends on
aids used or on mode: UNKNOWN. How strength is limited: UNKNOWN.

**Analysis board**
| Requirement | Status |
|---|---|
| Load from FEN, PGN, history or a collection | DOC [H8583825] |
| Toggle evaluation bar, engine lines, arrows, move feedback | DOC [H8583825] |
| Choose engine, maximum time or depth, number of lines | DOC [H8583825, H8708936] |
| Right-drag draws an arrow, right-click marks a square, left-click clears (web only) | DOC [H8568781] |
| Modifier keys change colour; mapping conflicts between articles | UNKNOWN [H8568781, H8609263] |
| X flips, Z focus mode, left/right step, up first, down last | DOC [H8609263] |
| Export PGN, FEN and animated GIF | DOC [H8705305, H8705915] |

**Game review.** Each move is graded by expected points lost (0 to 1 scale). DOC [H8572705]:

| Grade | Points lost |
|---|---|
| Best | 0 |
| Excellent | 0 to 0.02 |
| Good | 0.02 to 0.05 |
| Inaccuracy | 0.05 to 0.10 |
| Mistake | 0.10 to 0.20 |
| Blunder | 0.20 to 1.00 |

Extra grades mark a sound sacrifice, an outcome-changing move and a move that sets problems.
DOC [H8572705]. Pick your own names and icons. Accuracy is 0 to 100 per player. DOC [H8708970].
Accuracy formula, evaluation-to-points curve and performance rating formula: UNKNOWN.
DESIGN: fit a logistic curve on engine evaluation and player rating from open game data.

## 8. Competition

**Arena.** Continuous pairing until time ends. Win 2, draw 1, loss 0; second win in a row 3,
third and later 4. Ties: longest streak, most wins, fewest losses. DOC [H8562889].
**Swiss.** Fixed rounds, nobody eliminated, 1 / 0.5 / 0, a bye scores 1. DOC [H8558054, H8706000].
Tie-breaks start with Buchholz cut 1; eight methods in all, including Sonneborn-Berger,
direct encounter, wins, wins as Black and rating. Full order: UNKNOWN. DOC [H8572860].

**Daily tournament.** OBS settings [C9]: type, rules, rated, official, invite only, min and max
rating, group size, number advancing, tie-break on/off, vacation allowed, winner places,
registered count, games per opponent, total rounds, concurrent games, time control.
- Groups: 399 players at size 6 gave 67 groups. INF: rounded up. OBS [C9]
- Group row: points, tie-break value, advancing flag, plus a list of fair-play removals. OBS [C9]
- With tie-break off, tied players all advance. DOC [H8609725]
- Players over 10% timeouts in 90 days are barred by default. DOC [H8706010]
- Days per move from 1 to 14. DOC [H8598292]. Tie-break formula: UNKNOWN.

**Leagues.** Eight tiers; first rated game of the week joins a group of 50; points for wins and draws.
Numbers promoted fall from 20 at the bottom to 1 near the top. DOC [H8557800].
Leaving resets the week. DOC [H8557800]. Points per result and demotion: UNKNOWN.
A profile carries its league name. OBS [C4]. Use your own tier names.

**Leaderboards.** Top 50 in each category seen. Row: rank, score, player, country, title, W/L/D,
rank trend and score trend (direction, delta). Categories: daily, daily 960, rapid, blitz, bullet,
bughouse, blitz 960, three-check, puzzles, rush, battle. OBS [C12].

## 9. Community and safety

**Clubs.** OBS fields [C8]: name, ID, country, average daily rating, member count, created,
last activity, admins, visibility, join link, icon, HTML description. Members are grouped by
weekly, monthly and all-time activity.
Roles, DOC [H8724719]:
- Coordinator: create events, matches and vote chess.
- Admin: also post news, invite, remove, ban, read the audit log.
- Super admin: also change settings and roles; needs a paid plan.

**Team matches.** Two clubs, N boards, two games per board (one each colour). OBS: 54 boards gave
108 points, 6 boards gave 12 [C10]. Settings: min players, min games, autostart, time control. OBS [C10].
**Vote chess.** Club against club. DOC [H8614177]. Who may start one: UNKNOWN, articles conflict.

**Social**
- Friends, following, direct messages, group chat, notifications. DOC [H8724649, H8609673, H8618508]
- Messages accepted from everyone, friends or nobody. DOC [H8609673]
- Game chat: everyone, on request, friends only, or off. Turning it off mid-game is final for that game. DOC [H8609218, H8614781]
- Blocking needs unfriending first. It stops messages, challenges, friend requests, matching,
  joining the blocker's tournaments and commenting. DOC [H8609264]
- Report form can also block in one step. DOC [H8562517]
- A safe mode turns off messages, chat and comments. DOC [H16208488]
- Streak: counts active days, resets after three inactive days, can be hidden. DOC [H9714718]
- Friend limit and chat word filter: UNKNOWN.

**Fair play.** Accounts close with no warning; reports alone never close one; appeal is by a link
in the closure email. DOC [H8588324, H8568369, H15670385]. Detection method: UNKNOWN.

## 10. Accounts and plans

- Sign-up: skill level, email, password, username. DOC [H8584217]
- Username: 3+ characters; letters, digits, `_`, `-`; starts and ends with a letter or digit;
  not all digits; change once per 90 days. DOC [H8609530, H8557649]. Maximum length: UNKNOWN.
  API profile lookups use lowercase names. OBS [C4]
- Password: 8+ characters; articles differ on required character types: UNKNOWN [H8584217, H8572763].
  DESIGN: 8+ minimum and a breached-password check.
- Social login on mobile. DOC [H8584217]. Two-factor login: UNKNOWN.
- Guest: choose a level and get a random match, with no saved history. DOC [H8615312]
- Users can reopen an account they closed. DOC [H10971891]. Deletion is permanent and asks for the
  username. DOC [H8598425]

| Limit | Free | Lowest paid | Middle | Top |
|---|---|---|---|---|
| Games | Unlimited | Unlimited | Unlimited | Unlimited |
| Rated puzzles a day | 3 | Unlimited | Unlimited | Unlimited |
| Lessons | Beginner set + 1 a day | Unlimited | Unlimited | Unlimited |
| Full reviews a day | 1 (third-party) | 1 (third-party) | Unlimited | Unlimited |
| Rush and battle a day | 1 each | UNKNOWN (conflict) | Unlimited | Unlimited |
| Ads | Yes | No | No | No |
| Cloud engine, deepest review | No | No | No | Yes |

DOC [H8562418, H8652730, H8609703, H8708936]. "Third-party" means review blogs only.
Daily limits reset at midnight in the account's time zone. DOC [article 1244]. Prices: UNKNOWN (sources differ).

## 11. File formats

**FEN.** Standard six fields. OBS [C6].

**PGN.** OBS [C7]. Media type `application/vnd.chess-pgn`; several games per file.
- Standard tags: Event, Site, Date, Round, White, Black, Result, ECO, WhiteElo, BlackElo,
  TimeControl, Termination, UTCDate, UTCTime, SetUp, FEN.
- Extra tags: CurrentPosition, Timezone, ECOUrl, StartTime, EndDate, EndTime, Link, Match.
- Dates `YYYY.MM.DD`; times `HH:MM:SS` UTC. Unfinished result is `*`.
- Each move is followed by `{[%clk H:MM:SS.s]}`, the time left after it. Hours pass 24 in daily games.
- Termination is a sentence naming the winner and the reason: resignation, time, mate, abandonment,
  repetition, stalemate, insufficient material. Write your own wording.
- Import limits, variations, NAGs and bad-PGN handling: UNKNOWN.
  DESIGN: accept comments, variations and NAGs; report the line and move that failed.

**Position image.** A server image is built from a FEN and size in the query string. OBS as a URL in [C11]; not fetched.

## 12. Network

### 12.1 Public read API
Base path `/pub`, JSON over HTTPS, no login. OBS [C4 to C14].

| Path | Returns | Status |
|---|---|---|
| `player/{u}` | Profile | 200 |
| `player/{u}/stats` | Ratings and records | 200 |
| `player/{u}/games` | Current daily games | 200 |
| `player/{u}/games/to-move` | Games awaiting a move | 200 |
| `player/{u}/games/archives` | List of month URLs | 200 |
| `player/{u}/games/{YYYY}/{MM}` | Month as JSON | 403 blocked, schema UNKNOWN |
| `player/{u}/games/{YYYY}/{MM}/pgn` | Month as PGN | 200 |
| `player/{u}/clubs`, `/matches`, `/tournaments` | Membership and entries | 200 |
| `player/{u}/is-online` | Listed in third-party docs [S2] | 404, appears removed |
| `titled/{title}` | Usernames | 200 |
| `club/{slug}`, `/members`, `/matches` | Club data | 200 |
| `tournament/{slug}`, `/{round}`, `/{round}/{group}` | Tournament data | 200 |
| `match/{id}`, `match/{id}/{board}`, `match/live/{id}` | Team match | 200 |
| `country/{ISO}`, `country/{ISO}/clubs` | Country data | 200 |
| `puzzle`, `puzzle/random` | Daily puzzle | 200 |
| `streamers`, `leaderboards` | Lists | 200 |

Conventions, all OBS: times are Unix seconds; linked records carry their API address in `@id`;
missing optional fields are left out; big lists came back whole (22,674 members) with no paging.
Cache headers are `ETag`, `Last-Modified` and `max-age=5`; a matching `If-None-Match` gives 304;
cross-origin reads are open (`*`); HTTP/2 [C4, C11].
JSONP, gzip and refresh every 12 to 24 hours: third-party docs only [S2], untested.
DESIGN: use your own paths, and page any list over 100.

### 12.2 Live play protocol
**UNKNOWN**: transport, address, message format, login, reconnect and heartbeat. The only
WebSocket captured belonged to the bot check, not to play [C1].

DESIGN, original, for your build. WebSocket with JSON messages:
| Direction | Message | Fields |
|---|---|---|
| Client | `seek.start`, `seek.cancel` | time control, variant, rated, rating range |
| Server | `game.start` | game ID, colour, FEN, clocks, opponent |
| Client | `move` | game ID, ply, UCI move, client time |
| Server | `move.ok`, `move.reject` | ply, FEN, both clocks, reason |
| Client | `draw`, `resign`, `abort`, `rematch` | game ID, action |
| Server | `game.end` | result per side, reason, rating change |
| Client | `resume` | game ID, last ply seen |
| Both | `ping`, `pong` | time |

Rules: `ply` makes a resend harmless. On `resume` the server sends every missed move and the clocks.

## 13. Settings and persistence

| Setting | Values | Evidence (DOC) |
|---|---|---|
| Pieces, board, background, preset themes | List | H8594320 |
| Coordinates | Inside, outside, off | H8614003 |
| Piece animation | Off, slow, medium (default), fast, natural, arcade | H15880023 |
| Move sounds and sound theme | On/off, list | H8704531 |
| Legal move dots | On/off | H8708625 |
| Premoves, auto-queen | On/off | H8614003, H8614542 |
| Confirm move, live and daily | On/off each | H8609803 |
| Match range, incoming and outgoing | Rating offsets | H8614003 |
| Game chat, direct messages | See section 9 | H8609218, H8609673 |
| Board effects, streak display | On/off | H9090964, H9714718 |
| Notifications | Per type; clubs set separately | H8618508 |

All other defaults: UNKNOWN.

**Client storage: UNKNOWN.** Cookies, local storage and offline layout of the app were never reached.
The one cookie seen, `__cf_bm`, belongs to the site's bot protection [C1, C4].

**DESIGN data model**
- `users`(id, username, name_key unique, email, title, country, joined_at, last_seen_at, plan, status)
- `ratings`(user_id, mode, rating, rd, best, best_game_id, wins, losses, draws, updated_at)
- `games`(id, white_id, black_id, variant, time_control, class, rated, start_fen, fen, status, white_result, black_result, started_at, ended_at, tournament_id, match_id)
- `moves`(game_id, ply, uci, san, clock_ms, played_at), unique on (game_id, ply)
- `challenges`, `conditional_moves`, `vacations`
- `puzzles`(id, fen, solution, rating, rd, themes), `puzzle_attempts`, `rush_runs`
- `tournaments`, `tournament_players`, `rounds`, `groups`
- `clubs`, `club_members`(role), `club_matches`, `match_boards`
- `friends`, `follows`, `blocks`, `messages`, `reports`, `notifications`
- `settings`(user_id, key, value), synced by account and cached on the device
- `usage_counters`(user_id, feature, local_date, used)

## 14. Errors and edge cases

| Case | Behaviour | Status |
|---|---|---|
| API: unknown user | 404, JSON with `code` 0 and `message` naming the user | OBS [C14] |
| API: unknown path | 404, same shape, different message | OBS [C14] |
| API: write attempt | 405, empty body | OBS [C14] |
| API: archives requested too heavily | 403, plain-text block notice | OBS [C2] |
| API: invalid or future month | Hidden by that same block | UNKNOWN |
| API: too many requests | 429 | Third-party docs [S2], not seen |
| Web: suspected bot | 403 and a check page | OBS [C1] |
| Connection drops | Client retries by itself; help says allow 5 to 10 s, then reload | DOC [H8652402] |
| Player offline | Connection bars turn red and the clock flashes | DOC [H8652311] |
| Move lost in transit | Not recorded; clock keeps running | DOC [H8615100] |
| Free limit reached | Blocked until local midnight | DOC [H8652730]; screen UNKNOWN |
| Rating outside a player's range | Challenge refused | DOC [H8638581] |
| Illegal move, bad FEN, bad PGN, failed login, failed payment | | UNKNOWN |

DESIGN error shape: `{"error": {"code": "user_not_found", "message": "..."}}` with a stable code.

## 15. Evidence log
All captures made 2026-12-22 (UTC). Player names are left out here on purpose.

| ID | Request | Result |
|---|---|---|
| C1 | Browser visits to `/`, `/play`, `/play/online`, `/play/computer`, `/analysis`, `/puzzles`, `/login`, `/register`, `/membership` | 403 bot check on all nine |
| C2 | GET `/pub/player/{u}/games/2024/01`, `/2024/13`, `/2030/01` | 403 `text/plain`, 158 bytes |
| C3 | GET help-centre home and its `robots.txt` | 403 bot check |
| C4 | GET `/pub/player/{u}` | 200, 611 bytes, headers kept |
| C5 | GET `/pub/player/{u}/stats` | 200, 1,307 bytes |
| C6 | GET `/pub/player/{u}/games` and `/games/to-move` | 200, 14 games in the first |
| C7 | GET `/pub/player/{u}/games/2024/01/pgn` | 200, 196,482 bytes, 81 games |
| C8 | GET `/pub/club/{slug}`, `/members`, `/matches` | 200 |
| C9 | GET `/pub/tournament/{slug}`, `/1`, `/1/1` | 200, 399 players, 67 groups |
| C10 | GET `/pub/match/12803`, `/12803/1`, `/match/live/5833` | 200 |
| C11 | GET `/pub/puzzle`, `/puzzle/random`; repeat with ETag | 200; 304 |
| C12 | GET `/pub/leaderboards` | 200, 11 categories |
| C13 | GET `/pub/streamers` | 200, 794 entries |
| C14 | GET unknown user, GET unknown path, POST to a player | 404, 404, 405 |
| S1 | Apple and Google store listings | iOS app 4.10.45, needs iOS 17 |
| S2 | grainme.github.io/chess-com-pubapi | Unofficial API guide |

## 16. Biggest gaps, and how to close them
1. Live protocol, 2. screen layouts, 3. client storage, 4. review formulas, 5. on-screen errors.

A person can close 2, 3 and 5 by using the site normally with their own account and writing
down behaviour in their own words. Check the site's terms first, above all on automated access,
reverse engineering and building a competing service. For 1 and 4, use the DESIGN sections;
no copy is needed.

Clean-room tip: whoever studies the site should not write the code. The coder should see only this file.

## 17. Suggested build order (DESIGN)
1. Rules engine with move-count (perft) tests, FEN and PGN.
2. Accounts, live games, clocks and reconnects.
3. Matchmaking and ratings.
4. Game history and analysis board.
5. Bots, then puzzles.
6. Daily games, tournaments, clubs, paid plans.

Open resources: Stockfish (GPL v3, check its duties before bundling) and the Lichess
open database of games and puzzles (CC0).
