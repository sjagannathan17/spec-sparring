#!/usr/bin/env python3
"""Export Viber prompt history for this project from the local session store.

Source: ~/Library/Application Support/Viber/data/viber.db (read-only).
Output: docs/viber-history/prompts.json and prompts.md (user prompts, verbatim,
ISO + epoch timestamps, API keys redacted).

By default only the "Spec Sparring Partner architecture plan" session is
exported; pass --session <substring> to filter differently.
"""

import argparse
import json
import re
import sqlite3
from datetime import datetime, timezone
from pathlib import Path

DB = Path.home() / "Library/Application Support/Viber/data/viber.db"
PROJECT_DIR = "/Users/srinidhi/Viber/ISBA2438"
DEFAULT_SESSION = "Spec Sparring Partner architecture plan"
OUT_DIR = Path(__file__).resolve().parent.parent / "docs" / "viber-history"

REDACTIONS = [
    (re.compile(r"sk-[A-Za-z0-9_-]{16,}"), "[REDACTED:openai-style-key]"),
    (re.compile(r"ghp_[A-Za-z0-9]{20,}"), "[REDACTED:github-token]"),
    (re.compile(r"gho_[A-Za-z0-9]{20,}"), "[REDACTED:github-token]"),
    (re.compile(r"github_pat_[A-Za-z0-9_]{20,}"), "[REDACTED:github-pat]"),
    (re.compile(r"AKIA[0-9A-Z]{16}"), "[REDACTED:aws-key]"),
    (
        re.compile(
            r"(?i)((?:openai[_-]?api[_-]?key|api[_-]?key|secret|password|token)\s*[=:]\s*)(['\"]?)[A-Za-z0-9._/+-]{12,}\2"
        ),
        r"\1[REDACTED]",
    ),
]


def redact(text: str) -> tuple[str, int]:
    count = 0
    for pattern, replacement in REDACTIONS:
        text, n = pattern.subn(replacement, text)
        count += n
    return text, count


def iso(ms: int) -> str:
    return datetime.fromtimestamp(ms / 1000, tz=timezone.utc).isoformat()


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument(
    "--session",
    default=DEFAULT_SESSION,
    help="only export sessions whose title contains this substring (default: %(default)r)"
)
args = parser.parse_args()

conn = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
conn.row_factory = sqlite3.Row

all_sessions = conn.execute(
    """SELECT id, title, slug, time_created
       FROM session
       WHERE directory = ?
       ORDER BY time_created""",
    (PROJECT_DIR,),
).fetchall()
sessions = [s for s in all_sessions if args.session.lower() in s["title"].lower()]

export = []
redaction_count = 0
skipped_no_text = 0

for session in sessions:
    messages = conn.execute(
        """SELECT id, time_created, data
           FROM message
           WHERE session_id = ? AND json_extract(data, '$.role') = 'user'
           ORDER BY time_created, id""",
        (session["id"],),
    ).fetchall()
    for message in messages:
        parts = conn.execute(
            """SELECT data FROM part
               WHERE message_id = ?
                 AND json_extract(data, '$.type') = 'text'
               ORDER BY time_created, id""",
            (message["id"],),
        ).fetchall()
        texts = []
        for part in parts:
            payload = json.loads(part["data"])
            value = payload.get("text", "")
            if isinstance(value, str) and value.strip():
                texts.append(value)
        if not texts:
            skipped_no_text += 1
            continue
        text = "\n".join(texts)
        text, n = redact(text)
        redaction_count += n
        export.append(
            {
                "timestamp": iso(message["time_created"]),
                "epoch_ms": message["time_created"],
                "session_id": session["id"],
                "session_title": session["title"],
                "text": text,
            }
        )

OUT_DIR.mkdir(parents=True, exist_ok=True)

with open(OUT_DIR / "prompts.json", "w") as handle:
    json.dump(
        {
            "source": str(DB),
            "project_directory": PROJECT_DIR,
            "session_filter": args.session,
            "exported_at": iso(int(datetime.now(tz=timezone.utc).timestamp() * 1000)),
            "session_count": len(sessions),
            "prompt_count": len(export),
            "redaction_count": redaction_count,
            "prompts": export,
        },
        handle,
        indent=2,
        ensure_ascii=False,
    )

with open(OUT_DIR / "prompts.md", "w") as handle:
    handle.write("# Viber prompt history — verbatim export\n\n")
    handle.write(f"- Source: `{DB}` (read-only query of `message` + `part` tables)\n")
    handle.write(f"- Project: `{PROJECT_DIR}`\n")
    handle.write(
        f"- Session filter: `{args.session}` — {len(sessions)} of {len(all_sessions)} sessions, "
        f"{len(export)} prompts\n"
    )
    handle.write(f"- Exported: {iso(int(datetime.now(tz=timezone.utc).timestamp() * 1000))}\n")
    handle.write(f"- Redactions applied: {redaction_count}\n\n")
    current_session = None
    for entry in export:
        if entry["session_id"] != current_session:
            current_session = entry["session_id"]
            handle.write(f"## Session: {entry['session_title']}\n\n")
        handle.write(f"### {entry['timestamp']}\n\n")
        handle.write("```\n" + entry["text"] + "\n```\n\n")

conn.close()
print(f"sessions={len(sessions)} prompts={len(export)} redactions={redaction_count} skipped_no_text={skipped_no_text}")
