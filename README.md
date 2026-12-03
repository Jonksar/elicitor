# Elicitor

Elicitor is a React widget for collecting bug reports and feature requests inside your app. A user
marks the problem on screen and describes it in one sentence. The assistant asks follow-up questions
and reads back a structured report for the user to confirm before sending it.

In the [demo order page](examples/vite-react), the total says **€182.40** instead of **€224.40**.
Mark the total, type "The order total is wrong", and answer "€224.40" when the widget asks what
should be shown. Confirm the summary and the report appears as **Submitted**. The order total
stays wrong: Elicitor files the report, it doesn't fix the bug.

![Demo report confirming the order total should be €224.40](docs/assets/flow-4-summary.png)

## Run the demo without an API key

Use Node.js 24 LTS and pnpm 12.14.0.

```bash
git clone https://github.com/Jonksar/elicitor.git
cd elicitor
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite and click **Report a problem**. The order, reports and roadmap
votes are sample data. The demo uses a scripted model and keeps everything in browser memory, so
there's no backend to configure and reloading resets your changes.

## Add Elicitor to your app

The packages aren't published to npm yet. The source demo above is the way to try Elicitor today.
The [integration guide](docs/quick-start.md) shows how the React widget connects to your
server and includes a handler for the report endpoints. You supply authentication and report
storage. A real model needs credentials for your chosen provider; if the model is unavailable,
Elicitor still saves the original report.

The widget works on React 18 and later; the test suite runs on React 19. It ships English, Estonian,
Finnish and Russian text with [per-key overrides](docs/i18n.md). Use the floating button, attach
[your own trigger](packages/react-ui/README.md), or build your own UI with the
[headless React hooks](packages/react/README.md).

## Roadmap voting

The demo also has a roadmap. Vote for **Saved baskets** to move its sample count from 24 to 25,
then click again to remove your vote. Items marked Shipped don't accept votes.

[Set up roadmap voting](docs/roadmap.md) to group items by stage and let signed-in users vote.
Your server owns the items and votes. The roadmap can run on its own and doesn't call a model.

## What the widget captures

By default, the screenshot covers the **whole visible viewport**, not just the marked region.
The widget also keeps a console error buffer in memory from the moment the provider mounts.
You can turn either off. Read [what the widget collects and sends](docs/privacy.md) and the
[security checklist](docs/security.md) before enabling it in your app.

## Package references

| Package                                               | Use it for                                       |
| ----------------------------------------------------- | ------------------------------------------------ |
| [`@elicitor/react-ui`](packages/react-ui/README.md)   | Report widget, report list and roadmap UI        |
| [`@elicitor/react`](packages/react/README.md)         | Headless hooks and browser transports            |
| [`@elicitor/capture`](packages/capture/README.md)     | Screen marking and capture without React         |
| [`@elicitor/core`](packages/core/README.md)           | Report intake, domain types and in-memory stores |
| [`@elicitor/anthropic`](packages/anthropic/README.md) | Optional model adapter                           |

See also [adapters](docs/adapters.md), [theming](docs/theming.md) and
[contributing](CONTRIBUTING.md). The API is pre-1.0; breaking changes are listed in the package
changelogs as releases are made. Maintainers can follow the [release guide](docs/releasing.md).

MIT. See [LICENSE](LICENSE).
