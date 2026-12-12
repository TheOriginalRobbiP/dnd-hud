#!/usr/bin/env python3
"""Extract race and class catalogue data from the DCC Core Rulebook PDF.

Usage:
  python tools/extract_creation_data.py "E:/Dnd-hud/DungeonCrawlerCarlCore.pdf"

Outputs JSON next to the shared data files. The extraction is intentionally
conservative: it captures names, descriptions, prerequisites and bullet
benefits, then leaves the final wording for manual QA.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from pypdf import PdfReader

PAGE_JUNK = re.compile(
    r"^(Downloaded by|CHAPTER|CORE RULEBOOK|ROYAL COURT|ROY AL COURT|\d+$|[A-Z ]{8,}$)"
)
BULLET = re.compile(r"^[•\-]\s*(.+)$")
CLASS_TYPE = re.compile(r"^Class Type:\s*(.+)$", re.IGNORECASE)
PREREQ = re.compile(r"^Prerequisites?:\s*(.+)$", re.IGNORECASE)

# The 30 race entries in Chapter 3, in book order.
RACE_NAMES = [
    "Amazonian",
    "Arachnid",
    "Cat",
    "Cat Girl/Cat Boy",
    "Changbi Demon",
    "Changeling",
    "Crocodilian",
    "Doppelgänger",
    "Dwarf, Classic",
    "Dwarf, Fathom",
    "Elf, High",
    "Elf, City",
    "Elf, Night",
    "Frost Maiden",
    "Human",
    "Igneous",
    "Obsidian Butterfly",
    "Lajabless",
    "Primal",
    "Rat Hooligan",
    "Sasquatch",
    "Tetrakai",
    "Tigran",
    "Bune",
    "Caprid",
    "Grulke",
    "Hobgoblin",
    "Pocket Kuma",
    "Pterolykos",
    "Skyfowl",
]


def normalize(text: str) -> str:
    return (
        text.replace("\ufffd", "'")
        .replace("’", "'")
        .replace("‘", "'")
        .replace("“", '"')
        .replace("”", '"')
        .replace("—", " - ")
        .replace("–", " - ")
        .replace("  ", " ")
        .strip()
    )


def fix_name(name: str) -> str:
    return (
        name.replace("Doppelg'nger", "Doppelgänger")
        .replace("Boring Ol'", "Boring Ol'")
        .replace("PHysicker", "Physicker")
    )


def extract_text(pdf_path: str) -> list[str]:
    reader = PdfReader(pdf_path)
    return [page.extract_text() or "" for page in reader.pages]


def clean_lines(text: str) -> list[str]:
    lines = []
    for raw in text.splitlines():
        line = normalize(raw.strip())
        if not line:
            continue
        if PAGE_JUNK.match(line):
            continue
        if line.startswith("====="):
            continue
        lines.append(line)
    return lines


def is_title(line: str) -> bool:
    if len(line) < 2 or len(line) > 48:
        return False
    if line.endswith((".", ":", ";", ",")):
        return False
    if line.startswith(("•", "-", "+", "(", "[")):
        return False
    if line.isupper():
        return False
    return bool(re.search(r"[A-Za-z]", line)) and line[0].isupper()


def find_exact(lines: list[str], name: str, start: int, end: int) -> int | None:
    for i in range(start, end):
        if lines[i] == name:
            return i
    return None


def collect_bullets(lines: list[str], start: int, end: int) -> list[str]:
    bullets: list[str] = []
    for line in lines[start:end]:
        match = BULLET.match(line)
        if match:
            bullets.append(match.group(1).strip())
        elif bullets and line and not line.startswith(("•", "-")):
            # Continuation of the previous bullet.
            if len(line) < 160:
                bullets[-1] += " " + line
    return bullets


def extract_races(lines: list[str], start: int, end: int) -> list[dict]:
    positions = []
    for name in RACE_NAMES:
        idx = find_exact(lines, name, start, end)
        if idx is not None:
            positions.append((idx, name))
    positions.sort()

    races = []
    for n, (idx, name) in enumerate(positions):
        block_end = positions[n + 1][0] if n + 1 < len(positions) else end
        block = lines[idx + 1 : block_end]

        first_bullet = next((i for i, line in enumerate(block) if BULLET.match(line)), len(block))
        pre_bullet = block[:first_bullet]

        prereq_start = next(
            (i for i, line in enumerate(pre_bullet) if PREREQ.match(line)), None
        )
        if prereq_start is not None:
            description_lines = pre_bullet[:prereq_start]
            prereq_text = " ".join(pre_bullet[prereq_start:])
            match = PREREQ.match(prereq_text)
            prerequisites = match.group(1).strip() if match else prereq_text
        else:
            description_lines = pre_bullet
            prerequisites = ""

        bullets = collect_bullets(block, first_bullet, len(block))[:15]
        races.append(
            {
                "name": fix_name(name),
                "description": " ".join(description_lines).strip(),
                "prerequisites": prerequisites,
                "benefits": bullets,
            }
        )
    return races


def extract_classes(lines: list[str], start: int, end: int) -> list[dict]:
    classes = []
    for i in range(start, end):
        match = CLASS_TYPE.match(lines[i])
        if not match:
            continue

        name = None
        name_idx = None
        for j in range(i - 1, max(-1, i - 8), -1):
            if is_title(lines[j]) and not lines[j].startswith("Class Type"):
                name = lines[j]
                name_idx = j
                break
        if not name or any(c["name"] == name for c in classes):
            continue

        # Description is the prose between the name and the Class Type line.
        description = " ".join(
            line for line in lines[max(0, i - 4) : i] if not is_title(line)
        ).strip()

        block_end = end
        for j in range(i + 1, min(end, i + 40)):
            if CLASS_TYPE.match(lines[j]):
                block_end = j
                break

        bullets = collect_bullets(lines, i + 1, block_end)[:15]

        prerequisites = ""
        if name_idx is not None:
            pre = lines[max(0, name_idx - 12) : name_idx]
            prereq_start = next((k for k, line in enumerate(pre) if PREREQ.match(line)), None)
            if prereq_start is not None:
                prereq_text = " ".join(pre[prereq_start:])
                match = PREREQ.match(prereq_text)
                prerequisites = match.group(1).strip() if match else prereq_text
                # Stop at the first bullet or benefit line.
                prerequisites = re.split(r"[•�]", prerequisites)[0].strip()[:240]

        # Normalise a few OCR artefacts in the extracted names.
        clean_name = fix_name(name)

        classes.append(
            {
                "name": clean_name,
                "classType": match.group(1).strip(),
                "description": description,
                "prerequisites": prerequisites,
                "benefits": bullets,
            }
        )
    return classes


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 1

    pages = extract_text(sys.argv[1])
    lines = clean_lines("\n".join(pages))

    race_start = next(i for i, l in enumerate(lines) if l == "RACES")
    class_start = next(i for i, l in enumerate(lines) if l == "CLASSES")
    class_end = next(
        (i for i, l in enumerate(lines) if "RACE & CLASS POINT BUILD" in l.upper()),
        len(lines),
    )

    races = extract_races(lines, race_start, class_start)
    classes = extract_classes(lines, class_start, class_end)

    out_dir = Path(__file__).resolve().parent.parent / "server" / "src" / "shared" / "data"
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "races.generated.json").write_text(
        json.dumps(races, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    (out_dir / "classes.generated.json").write_text(
        json.dumps(classes, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    print(f"Races: {len(races)}")
    print(f"Classes: {len(classes)}")
    print(f"Wrote {out_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
