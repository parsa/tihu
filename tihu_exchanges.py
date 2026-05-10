#!/usr/bin/env python3
"""
Tihu Exchange Schedule Generator
================================

Generates pickup / drop-off logistics under the 2-2-3 custody order plus the
temporary work-day shuttle rule.

Usage
-----

    python exchange_schedule.py 2025-07-22                # agenda table (default)
    python exchange_schedule.py 2025-07-22 --days 21      # 21-day horizon
    python exchange_schedule.py 2025-07-22 --todo         # task-only list
    python exchange_schedule.py 2025-07-22 --ical tihu.ics  # .ics calendar file

Options
-------

* `--agenda`  Force columnar agenda (default if no other format selected)
* `--todo`    Emit only concrete actions you must perform
* `--ical`    Write a standard RFC 5545 iCalendar file
* `--days/-n` Horizon in days (default 14)

The script is 100 % self-contained; no third-party dependencies required.

Author: Parsa
"""

from __future__ import annotations

import argparse
import datetime as dt
import sys
import uuid

# --------------------------------------  Constants  ---------------------------
ANCHOR_MONDAY = dt.date(2025, 7, 14)              # Monday in a *father-weekend* week
EXCHANGE_WEEKDAYS = {1, 3, 6}                     # Tue(1), Thu(3), Sun(6)
WORKDAYS = {0, 1, 2, 3, 4}                        # Mon-Fri
LIBRARY_LOC = "Sunnyvale Public Library"
DAYCARE_LOC = "Daycare"

DROP_TIME   = dt.time(hour=8,  minute=30)
PICK_TIME   = dt.time(hour=17, minute=30)
EXCH_TIME   = dt.time(hour=17, minute=30)
# ------------------------------------------------------------------------------


# ------------------------------  Core rule helpers  ---------------------------
def week_parity(day: dt.date) -> int:
    """0 => father-weekend week, 1 => mother-weekend week."""
    monday = day - dt.timedelta(days=day.weekday())
    return ((monday - ANCHOR_MONDAY).days // 7) & 1


def custody_parent(day: dt.date) -> str:
    """Return 'father' or 'mother' for the *morning* of *day*."""
    wd = day.weekday()
    if wd in (2, 3):                 # Wed / Thu
        return "father"
    if wd in (0, 1):                 # Mon / Tue
        return "mother"
    return "father" if week_parity(day) == 0 else "mother"


def is_exchange_day(day: dt.date) -> bool:
    return day.weekday() in EXCHANGE_WEEKDAYS
# ------------------------------------------------------------------------------


# --------------------------------  Action builder  ----------------------------
def actions_for_day(day: dt.date, caretaker: str) -> list[dict]:
    """Return concrete actions for *day* as a list of dicts.

    Each dict has keys:
        date (datetime.date)
        time (datetime.time)
        summary (str)
        location (str)
    """
    acts: list[dict] = []
    parent  = custody_parent(day)
    wd      = day.weekday()
    working = wd in WORKDAYS

    if parent == "father" and working and caretaker != "dad":
        drop_loc = "" if caretaker == "mom" else DAYCARE_LOC

        # 08:30 drop every working morning we’re the custodial parent
        acts.append({
            "date": day,
            "time": DROP_TIME,
            "summary": f"Drop off Tihu ({caretaker} care)",
            "location": drop_loc,
        })

        # Pick-up time depends on whether a 17:30 exchange follows
        if caretaker == "daycare" and is_exchange_day(day):
            pick_time = (dt.datetime.combine(day, EXCH_TIME) - dt.timedelta(minutes=10)).time()  # 17:20
        elif not is_exchange_day(day):
            pick_time = PICK_TIME                                              # 17:30
        else:                                                                  # caretaker == "mom" + exchange
            pick_time = None

        if pick_time:
            acts.append({
                "date": day,
                "time": pick_time,
                "summary": f"Pick up Tihu ({caretaker} care)",
                "location": drop_loc,
            })

    if is_exchange_day(day):
        if parent == "mother":
            acts.append({
                "date": day,
                "time": EXCH_TIME,
                "summary": "Pick up Tihu / Exchange",
                "location": LIBRARY_LOC,
            })
        else:
            acts.append({
                "date": day,
                "time": EXCH_TIME,
                "summary": "Exchange custody",
                "location": LIBRARY_LOC,
            })
    return acts

# --------------------------------------------------------------------------------

# ----------------------------  Output formatters  -----------------------------
def _fmt_time(t: dt.time) -> str:
    return t.strftime("%H:%M")


def agenda_output(start: dt.date, span: int, caretaker: str) -> str:
    """Columnar agenda table."""
    header = (
        f"{'DATE':10} {'DAY':3} {'PERIOD':11} {'MY ACTION':29} {'WHEN':5}  WHERE/NOTES"
    )
    lines = [header]
    for offset in range(span):
        day = start + dt.timedelta(days=offset)
        period = "Exchange" if is_exchange_day(day) else (
            "Dad-day" if custody_parent(day) == "father" else "Mom-day"
        )
        acts = actions_for_day(day, caretaker)

        if not acts:
            lines.append(f"{day:%Y-%m-%d} {day:%a} {period:11} {'-':29}      -")
        else:
            for idx, a in enumerate(acts):
                date_col   = f"{day:%Y-%m-%d}" if idx == 0 else ""
                dwo_col    = f"{day:%a}"        if idx == 0 else ""
                period_col = period if idx == 0 else ""
                lines.append(
                    f"{date_col:10} {dwo_col:3} {period_col:11} {a['summary'][:29]:29} {_fmt_time(a['time']):5}  {a['location']}"
                )
    return "\n".join(lines)


def todo_output(start: dt.date, span: int, caretaker: str) -> str:
    """One line per concrete action; ideal for pasting into a task manager."""
    lines: list[str] = []
    for offset in range(span):
        for a in actions_for_day(start + dt.timedelta(days=offset), caretaker):
            lines.append(
                f"{a['date']:%Y-%m-%d} {a['date']:%a} {_fmt_time(a['time'])} {a['summary']} . {a['location']}"
            )
    return "\n".join(lines)


def ics_output(start: dt.date, span: int, caretaker: str) -> str:
    """Return an iCalendar string with every action as a 15-minute event."""
    tzid  = "America/Los_Angeles"
    now   = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    cal   = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Tihu Schedule//EN"]

    for offset in range(span):
        for a in actions_for_day(start + dt.timedelta(days=offset), caretaker):
            dtstart = dt.datetime.combine(a['date'], a['time']).strftime("%Y%m%dT%H%M%S")
            uid     = f"{uuid.uuid4().hex}@tihu"
            cal.extend([
                "BEGIN:VEVENT",
                f"DTSTAMP:{now}",
                f"UID:{uid}",
                f"DTSTART;TZID={tzid}:{dtstart}",
                "DURATION:PT15M",
                f"SUMMARY:{a['summary']}",
                f"LOCATION:{a['location']}",
                "END:VEVENT",
            ])
    cal.append("END:VCALENDAR")
    return "\n".join(cal)

# --------------------------------------------------------------------------------

# ----------------------------------  CLI entry  --------------------------------
def main(argv: list[str] | None = None) -> None:
    argv = argv if argv is not None else sys.argv[1:]

    ap = argparse.ArgumentParser(
        prog = "exchange_schedule.py",
        description = "Generate the next N days of custody logistics."
    )
    ap.add_argument("start", help="Start date (YYYY-MM-DD)")

    ap.add_argument("--days", "-n", type=int, default=14,
                    help="Horizon in days (default 14)")
    ap.add_argument("--caretaker", "-c",
                    choices=["dad", "mom", "daycare"], default="mom",
                    help="Who watches Tihu on your work-days (default %(default)s)")
    fmt = ap.add_mutually_exclusive_group()
    fmt.add_argument("--agenda", action="store_true", help="Columnar agenda table (default)")
    fmt.add_argument("--todo",   action="store_true", help="Task-only list")
    fmt.add_argument("--ical",   metavar="PATH",
                        help="Write .ics calendar file to PATH")

    args = ap.parse_args(argv)

    try:
        start_date = dt.date.fromisoformat(args.start)
    except ValueError as e:
        sys.exit(f"Invalid start date: {e}")

    if args.todo:
        print(todo_output(start_date, args.days, args.caretaker))
    elif args.ical:
        ics_text = ics_output(start_date, args.days, args.caretaker)
        with open(args.ical, "w", encoding="utf-8") as fh:
            fh.write(ics_text)
        print(f"Wrote {args.ical}")
    else:  # default agenda
        print(agenda_output(start_date, args.days, args.caretaker))


if __name__ == "__main__":
    main()
