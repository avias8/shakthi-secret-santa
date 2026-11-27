# Dance Class Secret Santa: Christmas 2026

Live at https://www.avivarma.ca/dance-secret-santa/

A dance-themed copy of the family Secret Santa (https://www.avivarma.ca/secret-santa/), with its own names list and draw.

## For the dancers

Open the page, tap your ticket, and shake Santa's gift box. Santa (in a tutu) talks you through it.
Once you draw, that phone is locked to you: it always reopens on your own ticket, and other tickets can't be picked on it.
Drawn tickets are crossed out on everyone's phone. Tapping one asks "Are you sure? You won't be able to select a different name after." for a dancer on a new phone; confirming shows their existing ticket and locks that phone to them. The 🔔 button turns the music off.

## For the organiser: `/admin/`

A live list: every dancer you add or remove saves straight to the site.

**One-time setup on your device:** a [fine-grained GitHub token](https://github.com/settings/personal-access-tokens/new) with
*Repository access → `dance-secret-santa`* and *Permissions → Contents → Read and write*. If you already have the family
Secret Santa token, you can edit it and add this repository instead of making a new one.

Then add the dancers, set the budget, date and note under **Details**, share the link or QR code from **Invite the dancers**,
and press **Close the hat & draw** when everyone's in. The organiser page shows who has drawn so far, and has an unlock link
for a phone shared by two dancers.

## How it works

Same engine as the family site: the draw happens once on the organiser page (each name drawn exactly once, checked),
recipients are stored scrambled and padded in `family.json`, phones lock with localStorage plus a cookie, and
"has drawn" marks live in a free public counter service keyed by hashes (no names sent). It runs on trust:
someone could still peek using a different phone.

## Files

| File | Purpose |
| --- | --- |
| `index.html`, `family.css`, `family.js` | Dancers page: stage, dancing Santa, tickets, gift box, confetti, disco Jingle Bells |
| `admin/index.html` | Organiser page: live list, couples, details, invite, draw |
| `family.json` | The live list and draw (created by the organiser page) |
| `app.js` | Draw, check, scrambling, GitHub save, shared marks |
| `style.css` | Organiser page styles |
