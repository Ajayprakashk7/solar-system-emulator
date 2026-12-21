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

## Immersive sky

The Milky Way layer comes from [Deep Star Maps 2020](https://science.nasa.gov/svs/deep-star-maps-2020/).
[HYG v4.2](https://www.astronexus.com/projects/hyg) supplies 1,605 stars brighter than visual magnitude 5 with a Hipparcos identifier and a measured B−V index. The scene uses a compressed magnitude response and an illustrative color ramp. The optional labels identify up to eight unobscured stars from 86 bright, named stars in the field of view. The sky remains fixed at J2000 and omits proper motion and parallax.

Run `python3 scripts/build-stars.py public/sky` to reproduce the two catalogue files. Add `--iau IAU-CSN.txt` with the [IAU name catalogue](https://www.pas.rochester.edu/~emamajek/WGSN/IAU-CSN.txt) to verify the names, identifiers and directions. The derived data files are CC BY-SA 4.0. See [source credits and processing notes](../public/sky/stars.txt).

The overview intentionally exaggerates planet sizes. While a world is in focus, the other bodies shrink to keep the destination visible. This camera adjustment leaves orbital positions and reported measurements unchanged. The tilted Earth uses a static [NASA Blue Marble](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-2181/) cloud layer. The original cloud_combined_8192.tif from the [NASA archive](https://eoimages.gsfc.nasa.gov/images/imagerecords/57000/57747/cloud_combined_8192.tif) was obtained from a [preserved copy with a matching checksum](https://github.com/voltura/voltura-worlds/blob/main/assets/orbit/ATTRIBUTION.md) and resized to 2,048 × 1,024 pixels.

## Earth flybys

The relative NASA NeoWs feed spans seven UTC dates beginning today. The list hides past approaches, uses each object's Earth-relative speed and nominal center-to-center distance at closest approach, and shows diameter bounds when available. The comparison uses the [CNEOS lunar distance](https://cneos.jpl.nasa.gov/glossary/LD.html) of 384,400 km. The data describe predicted encounters and do not give impact probabilities. An object's link opens its JPL Small-Body Database entry. The [JPL close-approach table](https://cneos.jpl.nasa.gov/ca/) has additional data, including uncertainty.
