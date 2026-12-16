"""Operational commands for the medicine registry.

Examples (run from ``backend/``):

    python -m app.drugs import
    python -m app.drugs refresh --country dz
    python -m app.drugs alerts --file alerts.json --source ANPP --country dz
    python -m app.drugs outbox --output drug-outbox.json
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from .. import models
from ..database import SessionLocal
from .alerts import import_alerts
from .authority import build_payload
from .catalog import ensure_catalog_loaded, import_catalog, refresh_catalog


def _print(value) -> None:
    print(json.dumps(value, ensure_ascii=False, indent=2, default=str))


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m app.drugs")
    sub = parser.add_subparsers(dest="command", required=True)

    imp = sub.add_parser("import", help="Import a CSV registry export")
    imp.add_argument("--csv", default=None, help="CSV path (default: bundled DZ dataset)")
    imp.add_argument("--country", default="dz")
    imp.add_argument("--edition", default=None)

    refresh = sub.add_parser("refresh", help="Download and import the registry export")
    refresh.add_argument("--country", default="dz")
    refresh.add_argument("--url", default=None)
    refresh.add_argument("--edition", default=None, help="Official edition label (e.g. 'JUIN 2026')")

    sub.add_parser("ensure", help="Import the bundled catalogue when empty")

    alerts = sub.add_parser("alerts", help="Import WHO / national alerts from JSON")
    alerts.add_argument("--file", required=True)
    alerts.add_argument("--source", default="ANPP")
    alerts.add_argument("--country", default=None)

    outbox = sub.add_parser("outbox", help="Export queued reports as GSMS-compatible JSON")
    outbox.add_argument("--output", default="-")

    args = parser.parse_args(argv)

    if args.command == "import":
        with SessionLocal() as db:
            _print(import_catalog(
                db, args.csv, country=args.country, edition=args.edition
            ))
        return 0

    if args.command == "refresh":
        _print(refresh_catalog(args.country, args.url, args.edition))
        return 0

    if args.command == "ensure":
        result = ensure_catalog_loaded()
        _print(result or {"status": "already_loaded"})
        return 0

    if args.command == "alerts":
        rows = json.loads(Path(args.file).read_text(encoding="utf-8"))
        if isinstance(rows, dict):
            rows = rows.get("alerts", [])
        with SessionLocal() as db:
            _print(import_alerts(
                db, rows, source=args.source, country=args.country
            ))
        return 0

    if args.command == "outbox":
        with SessionLocal() as db:
            reports = (
                db.query(models.DrugReport)
                .filter(models.DrugReport.status.in_(("received", "queued", "failed")))
                .order_by(models.DrugReport.created_at.asc())
                .all()
            )
            payload = [build_payload(report) for report in reports]
        text = json.dumps(payload, ensure_ascii=False, indent=2, default=str)
        if args.output == "-":
            print(text)
        else:
            Path(args.output).write_text(text, encoding="utf-8")
            _print({"exported": len(payload), "output": args.output})
        return 0

    parser.print_help(sys.stderr)
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
