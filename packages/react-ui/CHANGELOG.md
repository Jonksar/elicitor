# @elicitor/react-ui

## 0.1.0

### Minor Changes

- f9e9027: First release: intake engine, Anthropic adapter, screen capture, React hooks and the ready-made widget.
  
  Add a host-owned roadmap with per-user voting, headless and styled React views, and in-memory demo support.
  
  `@elicitor/core` has three entry points: the main one for hosts (`createIntake`, the `ModelAdapter` and `ReportStore` contracts, `createMemoryStore`, wire types), `@elicitor/core/testing` for the scripted fake model, and `@elicitor/core/engine` for the stateless single-turn building blocks.
- fc16a68: `<Roadmap />`: stage subtitles (`showStageHints`, new `roadmap_*_hint` messages), shipped items show their vote count as plain text, an SVG chevron on the vote button, descriptions clamped to three lines with a "Show more" toggle, and a 4/2/1-column stage grid driven by the widget's own width.

### Patch Changes

- Updated dependencies [f9e9027]
  - @elicitor/core@0.1.0
  - @elicitor/capture@0.1.0
  - @elicitor/react@0.1.0
