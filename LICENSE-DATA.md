# License of the language data

The MIT license in [LICENSE](LICENSE) covers the code. It does **not** cover `data.js`.

`data.js` is adapted from language articles on the
[English Wikipedia](https://en.wikipedia.org/), written by their contributors, and is
licensed under
[Creative Commons Attribution-ShareAlike 4.0 International](https://creativecommons.org/licenses/by-sa/4.0/).

**Changes made:** the year, paradigm, typing, designer and *influenced / influenced by* fields were
extracted from article infoboxes, fields that an infobox takes from
[Wikidata](https://www.wikidata.org/) ([CC0](https://creativecommons.org/publicdomain/zero/1.0/))
were filled in from there, link targets were resolved, paradigms and typing were grouped
by keyword, and a few values were corrected or removed. Paradigms and typing that an infobox
does not state were filled in from the text and categories of the article, from
[Comparison of programming languages by type system](https://en.wikipedia.org/wiki/Comparison_of_programming_languages_by_type_system),
from Wikidata, and from the same article in other language editions of Wikipedia
(also CC BY-SA 4.0).

**Source articles:** the `w` field of each entry is the article title; the article and its
list of authors are at `https://en.wikipedia.org/wiki/<title>`, which also links to the article
in the other languages.

If you redistribute or adapt `data.js`, keep this attribution, state your own changes, and
license the result under CC BY-SA 4.0 or a compatible license.
