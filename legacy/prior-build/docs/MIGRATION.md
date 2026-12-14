# Legacy inventory and migration

## Source audit

`legacy/book.html` contains the canonical title, price, category, description, and cover associations below. The old `index.html` and `booook.html` repeat most of this content; where they differ in coverage, the migration retains the broader inventory from `book.html`. The prototype did not provide dependable author or publication metadata. Its descriptions are recorded here as supplied and are not assumed to be accurate editorial copy.

## Catalog inventory

| Original title | Price | Category | Original cover | New cover | Original description |
|---|---:|---|---|---|---|
| Atomic Habits | ₹399 | Featured / Self-help | `atomic.jpg` | `atomic-habits.jpg` | Build good habits and break bad ones. |
| Thank you for leaving | ₹299 | Featured | `f2.jpg` | `thank-you-for-leaving.jpg` | An inspiring journey of dreams and destiny. |
| Rich Dad Poor Dad | ₹350 | Featured / Business | `f3.jpg` | `rich-dad-poor-dad.jpg` | Learn money, investing and financial freedom. |
| Think Like a Monk | ₹420 | Featured / Self-help | `f4.jpg` | `think-like-a-monk.jpg` | Wisdom for a calm and meaningful life. |
| Ikigai | ₹280 | Featured / Self-help | `f5.jpg` | `ikigai.jpg` | The Japanese secret to long and happy life. |
| Deep Work | ₹450 | Featured / Productivity | `f6.jpg` | `deep-work.jpg` | Rules for focused success in a distracted world. |
| Dracula | ₹600 | Horror | `h1.jpg` | `dracula.jpg` | A terrifying tale of a vampire and darkness where fears meets you directly . |
| The Shining | ₹880 | Horror | `h2.jpg` | `the-shining.jpg` | A haunted hotel and psychological terror. |
| IT | ₹920 | Horror | `h3.jpg` | `it.jpg` | Evil takes shape of fear itself. |
| Pet Sematary | ₹860 | Horror | `h4.jpg` | `pet-sematary.jpg` | Sometimes dead is better. |
| The Exorcist | ₹1,390 | Horror | `h5.jpg` | `the-exorcist.jpg` | A battle between faith and evil. |
| Bird Box | ₹960 | Horror | `h6.jpg` | `bird-box.jpg` | Do not open your eyes. |
| The Ring | ₹990 | Horror | `h7.jpg` | `the-ring.jpg` | A cursed video tape. |
| House of Leaves | ₹950 | Horror | `h8.jpg` | `house-of-leaves.jpg` | A house bigger inside than outside. |
| Hell House | ₹870 | Horror | `h9.jpg` | `hell-house.jpg` | The most haunted house. |
| Ghost Story | ₹720 | Horror | `h10.jpg` | `ghost-story.jpg` | Secrets never stay buried. |
| The Mist | ₹990 | Horror | `h11.jpg` | `the-mist.jpg` | Unknown terror in the fog. |
| Salem's Lot | ₹950 | Horror | `h12.jpg` | `salems-lot.jpg` | A town of vampires. |
| The Haunting | ₹730 | Horror | `h13.jpg` | `the-haunting.jpg` | A cursed mansion. |
| Mexican Gothic | ₹780 | Horror | `h14.jpg` | `mexican-gothic.jpg` | Dark secrets of a mansion. |
| The Stand | ₹980 | Horror | `h15.jpg` | `the-stand.jpg` | Good vs evil after apocalypse. |
| ROMEO AND JULIET | ₹600 | Love | `l1.jpg` | `romeo-and-juliet.jpg` | A story that makes you think what real love looks like |
| I dont love you anymore | ₹880 | Love | `l5.jpg` | `i-dont-love-you-anymore.jpg` | still in pain, stop reacting |
| I cannot say goodbye to you | ₹880 | Love | `l6.jpg` | `i-cannot-say-goodbye-to-you.jpg` | Byeeee |
| It Ends with Us | ₹880 | Love | `l2.jpg` | `it-ends-with-us.jpg` | No matter what happend it always us |
| Me before you | ₹880 | Love | `l3.jpg` | `me-before-you.jpg` | The promise to with someone in every step |
| THE SILENT PATIENT | ₹800 | Suspense | `s1.jpg` | `the-silent-patient.jpg` | A story that makes you think An creats fear |
| THE HOUSEMAID | ₹600 | Suspense | `s2.jpg` | `the-housemaid.jpg` | Trust becomes dangerous when nothing is what it apperes to be. |
| THE GIRL WITH NO NAME | ₹980 | Suspense | `s3.jpg` | `the-girl-with-no-name.jpg` | No-past, no identity only questionsss...??? |
| HER NAME WAS ROSE | ₹800 | Suspense | `s4.jpg` | `her-name-was-rose.jpg` | The more you learn about her the less safe and truth feels |
| MYSTERY | ₹600 | Suspense | `s5.jpg` | `mystery.jpg` | Every shadow hides a question, and every anwser craetes new fear. |
| ASKING FOR A FRIEND | ₹400 | Comedy | `c1.jpg` | `asking-for-a-friend.jpg` | A hilarious story of misunderstanding |
| HYPERBOLE AND A HALF | ₹900 | Comedy | `c2.jpg` | `hyperbole-and-a-half.jpg` | Really Good, Actually is a warm, witty comedy that finds big laughs in small, awkward moments and reminds us that life’s messiness can be genuinely funny. |
| REALLY GOOD ACTUALLY | ₹870 | Comedy | `c3.jpg` | `really-good-actually.jpg` | Hyperbole and a Half turns everyday chaos into laugh-out-loud stories, where simple moments become hilariously exaggerated and painfully relatable. |
| THE COMEDY OF ERRORS | ₹800 | Comedy | `c4.jpg` | `the-comedy-of-errors.jpg` | The Comedy of Errors is a fast-paced comedy full of mistaken identities and hilarious confusion, where one error leads to another laugh. |

## Retained unmatched covers

These old assets were not referenced in any of the audited prototype pages; they remain preserved and are not assigned to a book without evidence.

| Original cover | Preserved as |
|---|---|
| `c5.jpg` | `assets/images/books/covers/unidentified-comedy-cover-c5.jpg` |
| `l4.jpg` | `assets/images/books/covers/unidentified-romance-cover-l4.jpg` |
| `s6.jpg` | `assets/images/books/covers/unidentified-suspense-cover-s6.jpg` |

## Changes and notes

- Legacy filenames were changed to lowercase, hyphenated title slugs; the original-to-new mapping is recorded in the catalog and unmatched-cover tables above.
- Obvious title capitalization will be normalized in the new catalog: “Thank you for leaving” → “Thank You for Leaving”; “ROMEO AND JULIET” → “Romeo and Juliet”; “Me before you” → “Me Before You”; and the all-uppercase Suspense/Comedy titles will use title case. These are capitalization-only changes; titles needing verification remain flagged in `DATA_TODO.md`.
- Prices are unchanged. The displayed `₹1390` is formatted as `₹1,390` in this inventory without changing its value.
- The source descriptions contain spelling/grammar issues and two potentially mismatched comedy blurbs. They are preserved verbatim in the inventory; do not silently reuse them as verified copy.
- Prototype layout, styles, and scripts were moved into `legacy/`; original cover files were moved (not deleted) into `assets/images/books/covers/`.
