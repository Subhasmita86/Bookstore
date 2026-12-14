# Implementation decisions

- The original `book.html` prototype is the migration inventory's canonical source because it contains the most complete unambiguous title/price/image entries. `index.html` and `booook.html` contain overlapping copies of the same catalog.
- All three image files not referenced by the legacy HTML are retained as unidentified covers rather than guessed onto a book.
- The site remains framework-free and build-free, as required; mock data is local JSON and the API boundary is async.
- Bibliographic details not established by the original pages will remain `null` or be documented for follow-up instead of being fabricated.
