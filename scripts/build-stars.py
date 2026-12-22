#!/usr/bin/env python3
"""Rebuild the HYG 4.2 bright-star subset. Python 3.9+, standard library only.

Usage: python3 scripts/build-stars.py public/sky [--source hygdata_v42.csv.gz]
Optional: add --iau IAU-CSN.txt to independently check named stars against the
IAU Catalog of Star Names (2022-04-04) linked in stars.txt.
"""
import argparse
import csv
import gzip
import hashlib
import io
import json
import math
from pathlib import Path
import struct
from urllib.request import urlopen

SOURCE = "https://www.astronexus.com/downloads/catalogs/hygdata_v42.csv.gz"
CSV_SHA256 = "b2983a8d934e4f031cdb67bdd6c3437f8c5143cd6606a9573a9a9ac4b6375fd2"
# JPL Horizons uses the IAU 1976 fixed J2000 obliquity in this frame.
EPS = math.radians(84381.448 / 3600)
COS, SIN = math.cos(EPS), math.sin(EPS)
RECORD = struct.Struct("<5f")


def read_stars(source):
    if source:
        compressed = source.read_bytes()
    else:
        with urlopen(SOURCE, timeout=120) as response:
            compressed = response.read()
    data = gzip.decompress(compressed)
    if hashlib.sha256(data).hexdigest() != CSV_SHA256:
        raise ValueError("Unexpected HYG content. Verify the source before rebuilding.")
    rows = csv.DictReader(io.TextIOWrapper(io.BytesIO(data), encoding="utf-8"))
    selected = [r for r in rows if r["hip"] and r["ci"] and float(r["mag"]) < 5]
    if len(selected) != 1605 or len({r["hip"] for r in selected}) != len(selected):
        raise ValueError("Unexpected star count or duplicate HIP identifier")
    return sorted(selected, key=lambda r: (float(r["mag"]), int(r["id"])))


def direction(ra, dec):
    """J2000 equatorial radians to ecliptic, then to right-handed Three.js axes."""
    x = math.cos(dec) * math.cos(ra)
    y = math.cos(dec) * math.sin(ra)
    z = math.sin(dec)
    return x, z * COS - y * SIN, -(y * COS + z * SIN)


def verify_direction(record, ra_deg, dec_deg):
    """Invert the packed vector and compare to independently supplied angles."""
    x, north, back = record[:3]
    y = -back * COS - north * SIN
    z = -back * SIN + north * COS
    ra = math.radians(ra_deg)
    dec = math.radians(dec_deg)
    reference = (math.cos(dec) * math.cos(ra), math.cos(dec) * math.sin(ra), math.sin(dec))
    chord = math.dist((x, y, z), reference)
    return math.degrees(2 * math.asin(chord / 2)) * 3600


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--source", type=Path, help="Local copy of hygdata_v42.csv.gz")
    parser.add_argument("--iau", type=Path, help="Optional IAU-CSN.txt cross-check")
    args = parser.parse_args()
    stars = read_stars(args.source)
    packed = bytearray()
    names = {}
    for index, r in enumerate(stars):
        vector = direction(float(r["rarad"]), float(r["decrad"]))
        packed.extend(RECORD.pack(*vector, float(r["mag"]), float(r["ci"])))
        # Limit labels to bright names cross-checked against IAU-CSN 2022.
        name = r["proper"]
        if name and name not in ("Cih", "Uridim") and float(r["mag"]) < 2.5:
            names[name] = index

    if len(names) != 86 or names.get("Sirius") != 0:
        raise ValueError("Unexpected name index")
    for r, record in zip(stars, RECORD.iter_unpack(packed)):
        if not all(map(math.isfinite, record)) or abs(math.hypot(*record[:3]) - 1) > 1e-7:
            raise ValueError("Invalid packed star record")
        if verify_direction(record, float(r["ra"]) * 15, float(r["dec"])) > 0.05:
            raise ValueError(f'Coordinate mismatch for HIP {r["hip"]}')

    if args.iau:
        lines = args.iau.read_text(encoding="utf-8").splitlines()
        catalogue = {line[:18].strip(): line for line in lines if line and line[0] not in "#$"}
        errors = []
        for name, index in names.items():
            line = catalogue[name]
            if int(line[90:96]) != int(stars[index]["hip"]):
                raise ValueError(f"Unexpected HIP identifier for {name}")
            ra, dec = map(float, line[103:125].split())
            errors.append(verify_direction(RECORD.unpack_from(packed, index * RECORD.size), ra, dec))
        if max(errors) > 20:
            raise ValueError("Named star more than 20 arcseconds from IAU reference")
        print(f"Verified {len(names)} IAU identifiers, max separation {max(errors):.2f} arcsec")

    args.output.mkdir(parents=True, exist_ok=True)
    (args.output / "stars.bin").write_bytes(packed)
    (args.output / "stars.json").write_text(json.dumps(names, indent=2) + "\n", encoding="utf-8")
    print(f"{len(stars)} stars, {len(packed)} bytes, {len(names)} labels")


if __name__ == "__main__":
    main()
