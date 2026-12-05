"""Short #11: "You have never been still" - how fast you are moving through space right now.
Sources: Earth's spin at the equator ~1,670 km/h; orbit ~107,000 km/h (29.8 km/s) (Space.com "How fast is Earth moving?", Britannica);
Sun around the Milky Way ~220 km/s ~ 800,000 km/h, one lap ~230 million years (estimates 200-250 km/s, 225-250 Myr);
Sun vs the cosmic microwave background ~370 km/s ~ 1.3 million km/h (Planck/COBE dipole; sciencefocus, bigthink).
~230 Myr ago = Late Triassic, the first dinosaurs.  29.8 km/s x 4 s ~ 120 km.
"""
PAY, HIT = "cmb", "gal"
TEX = ["earth_day.jpg", "earth_night.jpg", "earth_clouds.jpg", "earth_spec.jpg", "sun.jpg"]
NOTES = {"orbit": ("sizes not to scale", 1760), "gal": "Milky Way illustration", "lap": "Milky Way illustration", "cmb": "illustration · motion relative to the cosmic microwave background"}
SEG = [
dict(id="hook", shot="you", say="Right now, you think you're sitting still.", ttl="YOU ARE HERE", ex=0.65, cfg=0.4),
dict(id="never", shot="you2", say="But you have never been still. Not for one second of your life.", ttl="YOU'VE NEVER BEEN", big="STILL", ex=0.75, cfg=0.4),
dict(id="spin", shot="spin", say="Earth spins you around at up to sixteen hundred seventy kilometers an hour.", ttl="EARTH'S SPIN", spd=1670),
dict(id="orbit", shot="orbit", say="At the same time, it's racing around the Sun at a hundred seven thousand kilometers an hour.", ttl="AROUND THE SUN", spd=107000),
dict(id="sent", shot="orbit2", say="In the time it took me to say that, you moved over a hundred kilometers.", ttl="YOU JUST MOVED", big="100+ km"),
dict(id="gal", shot="gal", say="And the Sun is dragging all of us around the galaxy, at about eight hundred thousand kilometers an hour.", ttl="AROUND THE GALAXY", spd=800000),
dict(id="lap", shot="lap", say="One lap takes about two hundred thirty million years. The last time we were here, the first dinosaurs were just appearing.", ttl="ONE LAP", sub="≈ 230 MILLION YEARS"),
dict(id="cmb", shot="cmb", say="And measured against the oldest light in the universe, we're flying at about one point three million kilometers an hour.", ttl="THROUGH THE UNIVERSE", spd=1300000, ex=0.7, cfg=0.4),
dict(id="end", shot="end", say="So tonight, when everything feels still, remember. You're flying.", ttl="YOU'RE", big="FLYING", ex=0.7, cfg=0.4),
dict(id="q", shot="end2", say="Which speed surprised you the most?", ttl="WHICH ONE", big="SURPRISED YOU?"),
]
