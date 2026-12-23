#!/usr/bin/env python3
"""Compare the merged PR 20 and the published historical data commit. Run from repository root."""
import csv
import io
import json
import subprocess
import sys
import tarfile
from collections import Counter

BASE = "610b205b637a628e362fc5fef73940e20966f7a3"
DATA = "a50fed89d78200de1303fda5f2bec2254eff8735"


def snapshot(revision):
    raw = subprocess.check_output(["git", "archive", revision, "data/claims", "data/verification"])
    claims, batches, retired = {}, {}, {}
    with tarfile.open(fileobj=io.BytesIO(raw)) as archive:
        for obj in archive:
            if not obj.name.endswith(".json"):
                continue
            data = json.load(archive.extractfile(obj))
            if obj.name.startswith("data/claims/"):
                for claim in data:
                    assert claim["id"] not in claims
                    claims[claim["id"]] = claim
            elif obj.name.startswith("data/verification/2026-12-21-"):
                for key in data["claims"]:
                    assert key not in batches
                    batches[key] = obj.name
                for key, reason in data.get("withdrawn", {}).items():
                    retired[key] = (obj.name, reason)
    return claims, batches, retired


def level(c):
    return c.get("verification", {}).get("level", "unreviewed")


def inventory():
    before, _, _ = snapshot(BASE)
    after, batches, retired = snapshot(DATA)
    queue = {k for k, c in before.items() if level(c) not in ("passage_supports", "expert_reviewed")}
    added = after.keys() - before.keys()
    assert before.keys() - after.keys() == retired.keys()
    assert set(batches) == added | {i for i in queue & after.keys() if level(after[i]) == "passage_supports"}
    assert all(before[i] == after[i] for i in before.keys() - queue)
    for key in sorted(queue | added):
        old, new = before.get(key, {}), after.get(key, {})
        source = new or old
        path, removed = retired.get(key, (batches.get(key, ""), {}))
        status = ("withdrawn" if removed else "new" if not old
                  else "checked-revised" if path else "pending")
        v = new.get("verification", {})
        row = dict(status=status, claim=key, perspective=source["perspectiveId"],
                   previous_level=level(old) if old else "", level=level(new) if new else "")
        for field in ("featureId", "firstDocumentedYear", "knowledgeType", "confidence", "coverage"):
            row["previous_" + field], row[field] = old.get(field), new.get(field)
        row["batch"] = path
        row["source"] = removed.get("sourceId") or " | ".join(x["sourceId"] for x in source["citations"])
        row["locator"] = removed.get("locator") or " | ".join(x["locator"] for x in source["citations"])
        row["passage_url"] = removed.get("url") or v.get("url", "")
        row["partial_checks"] = " ".join(k for k, x in v.get("checks", {}).items() if x == "partial")
        row["change_or_limit"] = removed.get("reason") or " ".join(v.get("corrections", [])) or v.get("uncertainty", "")
        yield row


if __name__ == "__main__":
    rows = list(inventory())
    print(dict(Counter(row["status"] for row in rows)), file=sys.stderr)
    output = csv.DictWriter(sys.stdout, fieldnames=rows[0], lineterminator="\n")
    output.writeheader()
    output.writerows(rows)
