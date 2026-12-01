---
# Event details — copy this file into the venue's folder:
# events/<continent>/<country>/<city>/<venue-name>/<event-name>.md
# The venue folder must contain a venue.md (see TEMPLATE-VENUE.md); the event
# inherits the venue's address, map, gear, links, and contact automatically.
# Required fields: title, status. Everything else is optional — delete any line
# that doesn't apply and it simply won't be shown.

title: "My Open Decks Night"
status: active            # active | inactive — flip to inactive when the event stops running

recurrence: "Every second Tuesday of the month"   # free text; DELETE this line for one-off events
                          # The site works out the "next" date itself for: "Every Thursday",
                          # "Every other Wednesday", "First Friday of every month",
                          # "Last Sunday of the month", "2nd and 4th Friday of the month".
                          # Anything else shows `date` while it's upcoming, then hides it.
date: 2026-08-11          # next/only occurrence (YYYY-MM-DD). One-offs auto-hide after this date.
                          # "Every other ..." needs one real date here to count fortnights from
time: "19:00–23:00"

genres: [house, techno, "drum & bass"]   # or [open format]
gear: "Bring your own controller"        # only if it differs from the venue's house setup
signup: "On-site list at 18:30"          # or a sign-up URL
cost: "Free entry"
age: "18+"

links:
  event-page: https://example.com/event
contact: "hello@example.com"             # only if different from the venue contact

added: 2026-07-31         # the date you submitted this
---

Write a short free-form description here: the vibe, what to expect, tips for
first-timers, typical slot length, how busy the sign-up list gets, and anything
else a nervous first-time DJ would want to know.
