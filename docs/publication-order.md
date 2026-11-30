# Publication ordering

Main/World layers: newest publishedAt or createdAt first, undated layers retain their source order. Add a publishedAt ISO date to new built-in layer definitions. New browser-created and imported layers receive createdAt automatically. A topic added to an existing layer does not change the layer's publication date.

Main/World topics: publishedAt, then createdAt, then date, newest first; undated entries stable. Editorial topics precede online source-watch signals. Live refresh timestamps never promote a layer. Existing explicit topicOrderField, ascending chronology, Space, Fever and Live Meteo rules remain unchanged. Regional distance ordering remains unchanged. Manual workspace ordering overrides automatic ordering, including before preview clipping.

New topics get createdAt automatically; edits retain existing createdAt. Set publishedAt explicitly for curated releases. Existing undated layers are not assigned invented creation dates; dated layer metadata reflects known release/update milestones.

Run: node --test tests/publication-order.test.mjs
