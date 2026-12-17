# 0002 Pages stay isolated

Status: Accepted
Date: 2026-12-12

## Context

Bookings needs a small part of Trucks, and Rescue plan detail needs one row style from Emergency detail. Importing the other page is the quick move, but then every operations screen depends on every other screen and no route can be changed or loaded alone.

## Decision

A page may not import another page. Three exits:

| Need                             | Move it to                                                   |
| -------------------------------- | ------------------------------------------------------------ |
| a visual block used by two pages | `components/organisms`                                       |
| a layout/shell used by two pages | `components/templates`                                       |
| shared logic                     | `hooks`, `utils` or a domain service                         |
| shared API data                  | the matching `services/<domain>` + shared TanStack Query key |

Parts used by one page only stay in `pages/operations/<Name>/Parts/`. A part that gains a second user moves up in the same change. Route entries in `src/app/<segment>/page.tsx` import page folders from `components/pages/operations/`; they never import one page from another page.

## Consequences

| Good                                   | Cost                                        |
| -------------------------------------- | ------------------------------------------- |
| a page can be changed or deleted alone | a new shared organism must be created early |
| renames do not spread across routes    | one extra folder for the first shared use   |

## Alternatives rejected

| Option                                | Why not                                      |
| ------------------------------------- | -------------------------------------------- |
| allow page imports with a review note | the note is never read after week two        |
| a shared `common/` folder             | it becomes the dumping ground for everything |
| copy the block into both pages        | copies drift, then one is fixed              |
