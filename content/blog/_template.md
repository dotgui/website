---
# Copy this file to content/blog/<your-slug>.md (lowercase, dashes). The
# filename is the URL: /blog/<your-slug>. Files starting with _ are ignored.
title: The headline
dek: One or two sentences under the headline, shown on the blog list too.
date: 2026-12-01            # YYYY-MM-DD, the day it ships
# updated: 2026-12-02       # optional, when you revise a published post
author: The dotgui team
tags: [launch]              # any of: launch, format, tools, ecosystem, decision
changelog: []               # changelog entry ids this post explains, e.g. [one-renderer]
# description: …            # optional search/social summary; defaults to dek
draft: true                 # remove this line to publish
---

Opening paragraph. Plain markdown: `code`, **bold**, *italic*, [links](/spec).

## A section heading

- Lists work.
- So do tables, pull quotes (`> text`) and callouts (`> [!DO] text`, `> [!DONT] text`).

```txt title="optional label"
Code blocks take a language and an optional title.
```

A `gui` block draws real .gui markup live on the page, and `gen:blog` checks
it with the validator, so a broken demo never ships:

```gui height=240 caption="What the reader sees under the drawing."
<gui version="0.4.4" name="Example">
  <col w="320" p="24" fill="#F4F4F6">
    <text value="Hello from a .gui file" font-size="18" font-weight="600" />
  </col>
</gui>
```

House style: no em or en dashes in prose.
