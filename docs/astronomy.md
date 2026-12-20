# What the explorer measures

The date control sets simulation time in UTC. The positions, distances and speeds are estimates for that time. They are calculated locally and work independently of the NASA media and encounter services. Use [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) for observations or navigation.

## Orbits

The explorer uses [JPL's approximate positions](https://ssd.jpl.nasa.gov/planets/approx_pos.html), with Table 1 from January 1800 up to January 2050. The longer fit in Tables 2a and 2b covers other dates in the UI's 1000–3000 range. The two independent fits can differ slightly at the boundaries. JPL gives nominal modern distance errors ranging from roughly 1,000 km for Mercury to 1.5 million km for Saturn. Errors can be larger outside that interval.

Earth represents the Earth–Moon barycenter. The scene uses the mean ecliptic and equinox of J2000, with the ecliptic north pole along the positive Y axis. The conversion from the astronomical frame is `(x, y, z) → (x, z, −y)`. The clock approximates JPL's dynamical time using UTC, which adds a small time offset. Light travel time and Earth-based viewing geometry are excluded.

The orbital speed estimate uses the two-body vis-viva equation with the Sun's gravitational parameter. Distance and speed come from the physical ellipse before visual scaling. [JPL's astrodynamic constants](https://ssd.jpl.nasa.gov/astro_par.html) give 149,597,870.7 km per astronomical unit. The rendering compresses orbit distances and enlarges bodies. Lighting, moon phases, spin zero points and pole orientations are illustrative. Planet rotation periods use the sign of the spin to represent retrograde motion.

## Planet facts

The reference data was checked on 20 December 2026. The numbers describe physical properties or representative averages. They do not change with the simulation date.

- [JPL planetary physical parameters](https://ssd.jpl.nasa.gov/planets/phys_par.html) supply volume-equivalent mean radii, masses, equatorial gravity and sidereal periods. Orbital periods use 365.25 days per Julian year. Gravity is rounded in units of standard Earth gravity.
- [JPL satellite discoveries](https://ssd.jpl.nasa.gov/sats/discovery.html) give 115 known moons for Jupiter, 293 for Saturn, 29 for Uranus and 16 for Neptune. The scene displays a selection. These counts can change after new discoveries.
- [NASA's temperature comparison](https://science.nasa.gov/solar-system/temperatures-across-our-solar-system/) gives surface temperatures for the rocky planets and the temperature at approximately one bar atmospheric pressure for the giant planets. [The Sun](https://science.nasa.gov/sun/facts/) rotates at different rates by latitude. The scene uses the equatorial rate.
- The adopted rotations for [Saturn](https://www.jpl.nasa.gov/news/scientists-finally-know-what-time-it-is-on-saturn/) and [Uranus](https://science.nasa.gov/missions/hubble/hubble-helps-determine-uranus-rotation-rate-with-unprecedented-precision/) follow the Cassini ring analysis and Hubble auroral measurements respectively. Winds at different latitudes can move at other rates.

## Reference checks

Run `npm run test:science`. The regression data comes from [Horizons vector tables](https://ssd-api.jpl.nasa.gov/doc/horizons.html) using DE441. Query target IDs 1 through 8 separately, with center `500@10` (Sun), geometric vectors, J2000 ecliptic frame, output units `KM-S`, vector table 2 and TDB Julian dates 2461394.5 and 2634166.25. The test compares the first position vector, its distance and the norm of the velocity, then checks the second distance against the long-range solution. The tolerances apply to these example epochs only.
