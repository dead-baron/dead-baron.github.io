title: Two phones, no server: the test that came before City Life Auto
kind: devlog
summary: Before City Life Auto there was a question: can a multiplayer game be free to play and cost almost nothing to run? Neon Asteroids was the test. It connects two players' devices directly, with no game server in between, and getting that to work on real phones took several tries.
image: /media/neon-asteroids-poster.jpg
updated: 2026-12-26

Dead Baron's games are meant to be free, and to stay free as more people play them. That only works if running them is cheap. So before anything big was built, a small game was made to find out how cheap multiplayer could get.

![The Neon Asteroids title card](/media/neon-asteroids-poster.jpg "Neon Asteroids, the test.")

[Neon Asteroids](/neon-asteroids/) is a one-against-one arcade shooter in a single web page. There is no game server. When you play someone online, your two devices talk straight to each other. That keeps the lag low and the hosting bill at zero, and it turned out to be the hardest part of the game to get right.

## Why no server

A server is the simple way to make an online game: everyone connects to one machine and it relays everything. It also costs money every month and adds a round trip to every shot.

Browsers can connect to each other directly, using the same technology video calls use. Two players a street apart, or an ocean apart, send their moves to each other and nowhere else. The catch is the introduction. Two phones cannot find each other on the internet without something to pass the first messages between them.

## First attempt: a public matchmaking service

An early online version used a free public service to make that introduction. Then that service went down for everyone who used it, and the game's multiplayer went with it. A game that depends on one free server someone else runs is only up when that server is.

## Second attempt: many relays instead of one

The fix was to stop depending on any single machine. The game now makes its introductions through several public relays at once, so no one outage takes it down. Once the two devices have swapped their details, the relays drop out and the match runs directly between the players.

A room is a four-character code. The letters and numbers that look alike are left out, so nobody has to ask whether that was a zero or an O. One player hosts and shares the code or an invite link, and the other joins.

## Third problem: the copy on your phone

The next failure looked like a network fault and was not. One phone would say it could not reach matchmaking while the other said there was no such room.

One of the two phones was running an older copy of the game, saved by its browser, and the two copies were looking for each other in different places. The game now carries a build stamp. It checks for a newer version every minute and whenever you come back to it, and shows a NEW VERSION READY button when it finds one.

## Fourth problem: networks that say no

Some networks will not let two devices connect directly at all. For those there is a backup relay that carries the match traffic, which is slower but works.

The game tests your network when the page loads, to decide whether it will need that relay. On iPads that test gave the wrong answer. Safari hides one of the details the test relied on, so iPads were treated as difficult networks and sent the slow way. The test now says "unknown" when it cannot tell, and every second connection attempt tries the relay anyway as a safety net.

## Who decides what

With no server there is no referee, so the two players split the job:

- The host decides the world: the rocks, the saucers, the round clock and the score.
- Each player decides their own ship: where it is and where it points.
- The shooter decides whether a shot hit. That way a hit you saw land always counts, and nothing is counted twice.

Positions are sent in the same units whatever the screen, so a phone and a widescreen monitor play the same field at the same speeds. The other ship is drawn about an eighth of a second in the past, between two known positions, which is why it glides instead of jumping.

## The small things that made it dependable

- **Quick Play that heals itself.** Everyone looking for a match waits in one shared room. If you sit alone in it for twenty seconds, the game quietly leaves and comes back in, which clears most stuck searches without you pressing anything.
- **A lobby you can play in.** While you wait there are rocks to shoot, and after twenty seconds a button offers a bot. If a real player turns up, the bot match is dropped.
- **Three seconds of grace.** A dropped connection only counts as leaving after three seconds, so a brief wobble is not a forfeit.
- **A rematch both players agree to.** Asking for a rematch does not start one. The other player has to accept.
- **A Network Test screen.** It checks each link in the chain in about fifteen seconds and ends in plain words, with a report a tester can copy and send.

## What it taught

Most of what looked like network trouble was something else: an old copy of the page, a test that misread one browser, a search that needed restarting. The cure each time was to make the problem visible, with a build number, a status line or a test screen, and then let the game fix it without being asked.

City Life Auto went the other way and has a server that decides everything, because a shared city of a hundred players needs a referee. The habits came along with it: say what is wrong in plain words, and never leave a player on a stale copy.

The question the test started from came along too. City Life Auto is built the same way round: one modest server to start with, and room to grow it as players arrive, so the cost of running the game stays in step with the people playing it. A game that is cheap to run is a game that can stay free.
