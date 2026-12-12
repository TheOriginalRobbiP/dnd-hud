#!/usr/bin/env python3
"""Extract Over City stat blocks into JSON for the HUD content browser.

Usage:
  python tools/extract_overcity.py "E:/Dnd-hud/DungeonCrawlerCarlCore.pdf"
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from pypdf import PdfReader

STAT_HEADER = re.compile(
    r"^(Mob|Boss|Elite|NPC|Neighborhood Boss|Borough Boss|City Boss|Quest Boss);\s*(.+)$",
    re.IGNORECASE,
)
SIZE = re.compile(r"(Tiny|Small|Petite|Medium|Large|Huge|Colossal|Gargantuan)\s*\((\d)\)", re.IGNORECASE)
ATTACK = re.compile(
    r"^(.+?):\s*(\d+\s*\+\s*F)\s*to hit,\s*(.+?),\s*(No damage|\d+\s*ft[^,]*)(?:,\s*(.*))?$",
    re.IGNORECASE,
)
PAGE_JUNK = re.compile(r"^(Downloaded by|=+ PAGE|\d+$|[A-Z ]{8,}$)")


def normalize(text: str) -> str:
    return (
        text.replace("\ufffd", "'")
        .replace("’", "'")
        .replace("‘", "'")
        .replace("“", '"')
        .replace("”", '"')
        .replace("—", " - ")
        .replace("–", " - ")
        .strip()
    )


def load_lines(pdf_path: str) -> list[str]:
    reader = PdfReader(pdf_path)
    lines: list[str] = []
    for page in reader.pages:
        for raw in (page.extract_text() or "").splitlines():
            line = normalize(raw.strip())
            if not line or PAGE_JUNK.match(line):
                continue
            lines.append(line)
    return lines


def parse_stat_block(lines: list[str], header_index: int, end: int) -> dict | None:
    header = STAT_HEADER.match(lines[header_index])
    if not header:
        return None
    kind = header.group(1).strip()
    type_line = header.group(2).strip()

    name = lines[header_index - 1].strip() if header_index > 0 else "Unnamed"
    name = (
        name.replace("T sarina", "Tsarina")
        .replace("T een", "Teen")
        .replace("Mortuarty", "Mortuary")
        .replace("Gobblin'", "Goblin'")
    )
    block = lines[header_index + 1 : end]

    size_match = SIZE.search(type_line)
    size_name = size_match.group(1).title() if size_match else "Medium"
    size = int(size_match.group(2)) if size_match else 4

    level = None
    health_slots = 0
    dr = None
    for i, line in enumerate(block):
        if line.lower().startswith("level") and "surprise" in line.lower():
            if i + 1 < len(block):
                tokens = block[i + 1].split()
                if tokens and tokens[0].isdigit():
                    level = int(tokens[0])
                if len(tokens) >= 5 and tokens[4].isdigit():
                    dr = int(tokens[4])
        if "%" in line and line.count("%") >= 2:
            health_slots = line.count("%")
        elif re.fullmatch(r"(\d+\s+)+", line) and not health_slots:
            # The slot-value row above the percentages.
            candidate = len(line.split())
            if 1 <= candidate <= 20:
                health_slots = candidate

    stats = {}
    stat_mods = {}
    for i, line in enumerate(block):
        if line.lower().replace(" ", "") in ("strintcondexcha", "strintcondexcha"):
            if i + 1 < len(block):
                tokens = re.findall(r"(\d+)\s*\(([+-]?\d+)\)", block[i + 1])
                for key, (score, mod) in zip(["STR", "DEX", "CON", "INT", "CHA"], tokens):
                    stats[key] = int(score)
                    stat_mods[key] = int(mod)
            break

    attacks = []
    for line in block:
        match = ATTACK.match(line)
        if match:
            attacks.append(
                {
                    "name": match.group(1).strip(),
                    "toHit": match.group(2).replace(" ", ""),
                    "damage": match.group(3).strip(),
                    "range": match.group(4).strip(),
                    "notes": (match.group(5) or "").strip(),
                }
            )

    notes = []
    notes_started = False
    for line in block:
        if line.lower().startswith("notes:"):
            notes_started = True
            notes.append(line.split(":", 1)[1].strip())
        elif notes_started:
            notes.append(line)

    return {
        "name": name,
        "kind": kind,
        "type": type_line,
        "size": size,
        "sizeName": size_name,
        "level": level,
        "healthSlots": health_slots or (level or 1),
        "healthSlotValue": stat_mods.get("CON", 1),
        "dr": dr if dr is not None else 3,
        "stats": stats,
        "statMods": stat_mods,
        "attacks": attacks,
        "notes": " ".join(notes).strip(),
    }


SECTION_NAMES = [
    "Heavensworth",
    "Noir Town",
    "Ruined Snowtime",
    "The Necropolis",
    "Hate High",
    "Most Fowl Murder",
    "A Shelf on an Elf",
    "The Show Must Go On",
]

def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 1

    lines = load_lines(sys.argv[1])
    chapter8 = next(i for i, line in enumerate(lines) if line.startswith("CHAPTER 8") and i > 1000)
    start = max(
        i for i, line in enumerate(lines) if line.startswith("Neighborhood: Heavensworth") and i < chapter8
    )
    end = chapter8
    section = lines[start:end]

    headings = []
    for i, line in enumerate(section):
        for name in SECTION_NAMES:
            if re.fullmatch(rf"(Neighborhood|Quest):\s*{re.escape(name)}", line, re.IGNORECASE):
                headings.append((i, line))
                break
    headings.sort()

    sections = []
    for n, (index, heading) in enumerate(headings):
        next_index = headings[n + 1][0] if n + 1 < len(headings) else len(section)
        block = section[index:next_index]
        stat_blocks = []
        for j, line in enumerate(block):
            if STAT_HEADER.match(line):
                next_header = next(
                    (k for k in range(j + 1, len(block)) if STAT_HEADER.match(block[k])),
                    len(block),
                )
                parsed = parse_stat_block(block, j, next_header)
                if parsed:
                    stat_blocks.append(parsed)

        kind = "neighborhood" if heading.lower().startswith("neighborhood:") else "quest"
        name = heading.split(":", 1)[1].strip()
        theme = next((line for line in block if line.startswith("Floor:")), "")
        description_lines = []
        for line in block[1:]:
            if line.startswith("Floor:"):
                continue
            if line.isupper() and len(line) > 3:
                break
            description_lines.append(line)

        sections.append(
            {
                "kind": kind,
                "name": name,
                "theme": theme,
                "description": " ".join(description_lines[:12]).strip(),
                "statBlocks": stat_blocks,
            }
        )

    out_dir = Path(__file__).resolve().parent.parent / "server" / "src" / "shared" / "data"
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "overcity.generated.json").write_text(
        json.dumps(sections, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    print(f"Sections: {len(sections)}")
    for entry in sections:
        print(f"  {entry['kind']}: {entry['name']} — {len(entry['statBlocks'])} stat blocks")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
