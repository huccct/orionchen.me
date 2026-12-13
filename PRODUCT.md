# Orion Chen’s personal website

<!-- impeccable:product-schema 1 -->

## Platform

web

## Purpose

Explore Orion Chen’s writing, knowledge maps, code, documentary work and books.
Visitors can read a post, try an experiment or leave a message in the guestbook.

## Positioning

The site is Orion’s personal computer. The apartment, terminal and published
pages give visitors different ways to reach the same work.

## Operating Context

Chinese (`/`) and English (`/en`) open the same apartment on desktop and mobile.
The header links directly to Writing, Knowledge Maps, Works and Reading.
Visitors can also enter the CRT terminal and browse with links or commands.
The site uses Next.js App Router, React, Three.js and content-collections.

## Capabilities and Constraints

Keep published URLs, comments, RSS and book recommendations intact. Switching
languages keeps visitors on the corresponding page when available and otherwise
opens a relevant index. Preserve the redirects from `/town`, `/en/town` and `/matrix`.

## Brand Commitments

Keep Orion’s handwritten signature and pixel rabbit. The desk reappears in the
archive illustrations. Shared typography, colors and navigation connect the room
to every section. `/classic` and `/en/classic` are Orion’s personal profiles.
Visual and interaction details live in [DESIGN.md](DESIGN.md).

## Evidence on Hand

- Articles in `src/content/posts/` and learning topics in `src/content/learning/`.
- Code experiments and documentary entries in `src/content/works/`.
- Bilingual copy and reading recommendations in `src/i18n/dictionaries/`.
- Book covers and source records in `public/images/books/`.

## Product Principles

- Keep every section reachable without typing a command or running WebGL.
- Present the author’s actual content and real cover artwork.
- Preserve access to existing content across languages and screen sizes.
