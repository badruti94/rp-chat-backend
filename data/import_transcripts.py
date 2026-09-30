#!/usr/bin/env python3
"""Parse Fantasia paste (user:/ai:) and POST into local API. No 9Router."""
from __future__ import annotations

import json
import re
import urllib.error
import urllib.request
from pathlib import Path

BASE = "http://localhost:3000"
DATA = Path(__file__).resolve().parent

JUNK = (
    "Postingan baru!",
    "Kirim selfie cepat buat nyapa kamu",
    "Yang ini agak terlalu hot",
    "Tadi aku mau hapus foto ini",
    "Aku jadi merona cuma mikirin kamu lihat foto ini",
)

SPECS = [
    {"name": "Rhaen", "file": "rhaen.txt", "title": "Fantasia — Rhaen"},
    {"name": "Araya", "file": "araya.txt", "title": "Fantasia — Araya"},
    {"name": "Luna", "file": "luna.txt", "title": "Fantasia — Luna"},
]


def api(method: str, path: str, body=None):
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(
        BASE + path,
        data=data,
        method=method,
        headers={"Content-Type": "application/json"} if body is not None else {},
    )
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode())


def clean(text: str) -> str:
    kept = []
    for line in text.splitlines():
        s = line.strip()
        if any(j.lower() in s.lower() for j in JUNK):
            continue
        kept.append(line.rstrip())
    out = "\n".join(kept).strip()
    return re.sub(r"\n{3,}", "\n\n", out)


def parse_turns(block: str) -> list[dict]:
    m = re.search(r"(?im)^(user|ai)\s*:", block)
    if not m:
        return []
    parts = re.split(r"(?im)^(user|ai)\s*:", block[m.start() :])
    turns = []
    i = 1
    while i + 1 < len(parts):
        role_raw = parts[i].strip().lower()
        content = clean(parts[i + 1])
        i += 2
        if not content:
            continue
        turns.append(
            {
                "role": "user" if role_raw == "user" else "assistant",
                "content": content,
                "kind": "text",
            }
        )
    return turns


def main():
    chars = {c["name"]: c["id"] for c in api("GET", "/characters")["data"]}
    print("characters", chars)
    summary = []
    for spec in SPECS:
        cid = chars[spec["name"]]
        text = (DATA / spec["file"]).read_text(encoding="utf-8")
        turns = parse_turns(text)
        chat = api(
            "POST",
            "/chats",
            {"character_id": cid, "title": spec["title"]},
        )["data"]
        chat_id = chat["id"]
        for turn in turns:
            api("POST", f"/chats/{chat_id}/messages", turn)
        hist = api("GET", f"/chats/{chat_id}/messages")["data"]
        roles = [m["role"] for m in hist]
        junk_left = sum(
            1
            for m in hist
            if any(j.lower() in m["content"].lower() for j in JUNK)
        )
        row = {
            "name": spec["name"],
            "chat_id": chat_id,
            "imported_turns": len(turns),
            "stored": len(hist),
            "first_role": roles[0] if roles else None,
            "last_role": roles[-1] if roles else None,
            "junk_left": junk_left,
        }
        summary.append(row)
        print(row)
    Path("/home/badru/.hermes/cache/scratch/import-summary.json").write_text(
        json.dumps(summary, indent=2)
    )


if __name__ == "__main__":
    main()
