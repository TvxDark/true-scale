"""Short #12: BepiColombo reaches Mercury after 8 years (news, Dec 2026).
Sources: ESA "Latest updates: BepiColombo's arrival at Mercury"; The Register 24 Nov 2026; spaceandsky.com (separation 9 Dec):
launched 20 Oct 2018 (Ariane 5, Kourou); 9 flybys: 1 Earth, 2 Venus, 6 Mercury (ESA "Journey to Mercury"), used to shed speed;
Mercury orbit insertion 21 Nov 2026 from 18:24 UTC; a software fault cut the burn (~77% of the planned change) -> 75 h orbit instead of 58 h;
the two orbiters (ESA's MPO, JAXA's Mio) separate on 9 Dec (10 Dec in Japan); science from April 2027.
Mercury: day side ~430 C, night ~ -180 C (NASA). Falling toward the Sun speeds a spacecraft up, so it must brake (ESA).
"""
PAY, HIT = "glitch", "arrive"
TEX = ["mercury.jpg", "earth_day.jpg", "earth_night.jpg", "earth_clouds.jpg", "earth_spec.jpg", "venus.jpg", "sun.jpg"]
NOTES = {"brake": "orbits schematic", "fly": "orbits schematic", "orbit": "orbit sizes schematic", "split": "illustration"}
SEG = [
dict(id="hook", shot="hook", say="This spacecraft just spent eight years falling toward the Sun.", ttl="8 YEARS", sub="FALLING TOWARD THE SUN", ex=0.7, cfg=0.4),
dict(id="why", shot="mercury", say="All to reach the smallest planet. Mercury.", ttl="ITS TARGET", big="MERCURY"),
dict(id="brake", shot="brake", say="The problem? Falling toward the Sun makes you faster and faster. So it had to brake the entire way.", ttl="THE PROBLEM", sub="IT HAD TO BRAKE"),
dict(id="fly", shot="fly", say="It swung past Earth once, Venus twice, and Mercury six times, just to slow down.", ttl="9 FLYBYS", sub="JUST TO SLOW DOWN"),
dict(id="arrive", shot="arrive", say="Then, on November twenty-first, it fired its engine to get captured.", ttl="NOV 21, 2026", sub="ORBIT INSERTION"),
dict(id="glitch", shot="glitch", say="And a software glitch cut the burn short.", ttl="SOFTWARE", big="GLITCH", ex=0.75, cfg=0.4),
dict(id="orbit", shot="orbit", say="It still made it into orbit, but a wider one. One lap takes seventy-five hours instead of fifty-eight.", ttl="IT MADE IT", sub="75 h ORBIT INSTEAD OF 58 h"),
dict(id="hot", shot="hot", say="Down there, the day side hits four hundred thirty degrees. The night side, minus one hundred eighty.", ttl="430°C", sub="NIGHT: −180°C"),
dict(id="split", shot="split", say="And on December ninth, it splits in two. A European orbiter and a Japanese one, each with its own job.", ttl="DECEMBER 9", sub="ONE SPACECRAFT BECOMES TWO"),
dict(id="end", shot="end", say="Eight years of falling, to finally look closer at the planet nearest the Sun. What do you hope it finds?", ttl="WHAT WILL", big="IT FIND?", ex=0.65, cfg=0.45),
]
