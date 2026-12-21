"""Reproduce the historical access comparators. No network or runtime model dependencies.

Supply the two source PDFs in docs/audits/MODERN_EVIDENCE.md, in that order.
Python 3.10+ and Poppler pdftotext -layout are required to re-extract tables.
By default check the committed CSV. Pass --write to regenerate it.
"""

import argparse
import csv
import hashlib
import io
from pathlib import Path
import re
import subprocess

OUTPUT = Path(__file__).resolve().parents[2] / "data/research/modern-indicators.csv"
DIGESTS = {
    "oecd": "fddd8a3b8504e75d9d0823707c027ab868760d4b088b341a249c757417d6d6d0",
    "itu": "e3f548de662a22abc5a1d18c36be4d7391c9830a4d97ed87e5c24e5b473c4e88",
}
# Table 5.2 puts SSA fifth. Tables 5.3 and 5.4 put it last before World.
QUALITY = "WE EE WO LA SSA MENA EA SSEA".split()
EDUCATION = "WE EE WO LA EA SSEA MENA SSA World".split()
# Read from the labelled bars on ITU printed pp. 3 and 7. Text extraction
# interleaves bar labels in different orders, especially in the rural panel.
# Store the visually verified order and reconcile the pair on each chart row.
# Group, female, male, urban, rural
INTERNET = [
    ("World", 74, 79, 82, 63),
    ("Africa", 38, 45, 52, 23),
    ("Americas", 88, 87, 89, 80),
    ("Arab States", 70, 78, 77, 56),
    ("Asia-Pacific", 77, 83, 86, 72),
    ("CIS", 92, 93, 94, 89),
    ("Europe", 92, 93, 94, 89),
    ("Low-income", 28, 37, 41, 17),
    ("Lower-middle-income", 62, 72, 77, 52),
    ("Upper-middle-income", 88, 89, 90, 81),
    ("High-income", 93, 94, 95, 90),
    ("LDCs", 37, 44, 48, 30),
    ("LLDCs", 40, 47, 54, 28),
    ("SIDS", 64, 66, 74, 38),
]


def read_pdf(path, publication):
    if hashlib.sha256(path.read_bytes()).hexdigest() != DIGESTS[publication]:
        raise ValueError(f"{publication} source changed. Check edition and column order.")
    raw = subprocess.run(
        ["pdftotext", "-layout", str(path.resolve()), "-"],
        check=True, capture_output=True,
    ).stdout.decode()
    return [" ".join(line.split()) for line in raw.splitlines() if line.strip()]


def extract_table(lines, title, columns, years):
    start = next(i for i, line in enumerate(lines) if line.startswith(title))
    stop = next(i for i in range(start, len(lines)) if lines[i].startswith("Note:"))
    section = lines[start:stop]
    header = next(row for row in section if "(WE)" in row)
    if header.replace("(", "").replace(")", "").split() != columns:
        raise ValueError(f"{title} grouping changed")
    rows = [line.split() for line in section if re.match(r"^\d{4} ", line)]
    if [int(row[0]) for row in rows] != list(years):
        raise ValueError(f"{title} missing or extra year")
    for year, *cells in rows:
        for region, value in zip(columns, cells, strict=True):
            if value != ".." and not re.fullmatch(r"[0-9]+(?:\.[0-9])?", value):
                raise ValueError(f"{title} unexpected cell {value}")
            yield year, region, "" if value == ".." else value


def generate(oecd, itu):
    stream = io.StringIO()
    out = csv.writer(stream, lineterminator="\n")
    out.writerow(["publication", "locator", "year", "region_or_group", "indicator", "unit", "value"])
    for table, field, unit, columns, years in [
        ("5.2", "quality_years", "ordinal", QUALITY, [1820, 1870, 1913, 1950, 1973, 2008]),
        ("5.3", "basic_attainment", "percent", EDUCATION, range(1870, 2011, 10)),
        ("5.4", "mean_years", "years", EDUCATION, range(1850, 2011, 10)),
    ]:
        for year, region, value in extract_table(oecd, "Table " + table + ".", columns, years):
            out.writerow(["OECD-IISH-2014", "table " + table, year, region, field, unit, value])
    for page, first, second, offset in [(3, "female", "male", 0), (7, "urban", "rural", 2)]:
        start = itu.index("World " + first.title() + " " + str(INTERNET[0][offset + 1]))
        for i, (group, *numbers) in enumerate(INTERNET):
            labels = " ".join(itu[start + i * 2:start + i * 2 + 2])
            values = numbers[offset:offset + 2]
            if not labels.startswith(group + " ") or sorted(map(int, re.findall(r"\d+", labels))) != sorted(values):
                raise ValueError(f"Recheck printed ITU page {page}, {group}")
            for sex_or_residence, value in zip((first, second), values, strict=True):
                out.writerow(["ITU-2026", "p. " + str(page), 2026, group,
                              "internet_use_" + sex_or_residence, "percent", value])
    return stream.getvalue()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("oecd", type=Path)
    parser.add_argument("itu", type=Path)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    result = generate(read_pdf(args.oecd, "oecd"), read_pdf(args.itu, "itu"))
    if args.write:
        OUTPUT.write_text(result, encoding="utf-8")
    elif OUTPUT.read_text(encoding="utf-8") != result:
        raise SystemExit("Committed access indicators differ from source tables.")
    print(f"{OUTPUT.name}: {result.count(chr(10)) - 1} cells including missing values")
