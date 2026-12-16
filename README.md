# Elicitor

**Turn "this is broken" into a bug report someone can act on.**

Elicitor is a React widget for bug reports and feature requests. Users mark the problem on screen.
An assistant asks follow-up questions while the page is still open, then shows a structured report
that users can correct and confirm. You choose the backend, database and model.

[Try the live demo](https://jonksar.github.io/elicitor/) · [Integration guide](docs/quick-start.md) ·
[What gets captured](#what-the-widget-captures)

The demo runs in your browser with a scripted assistant. No account or API key needed.

![A shopper marks €182.40, answers a follow-up, adds the missing tray and confirms the report](docs/assets/order-report.gif)

## What the developer receives

The shopper starts with **"The order total is wrong."** Here's what the
[confirmed demo report](docs/assets/order-report.png) says after one question and a correction:

| Field     | Report                                                                                       |
| --------- | -------------------------------------------------------------------------------------------- |
| Shown now | Order 10482 shows €182.40.                                                                   |
| Should be | €224.40 including the €42 tray                                                               |
| Steps     | Open order 10482. Add €69.00 + €59.40 + €54.00 + €42.00. Compare the sum with the Total row. |

Try it in English. Click **Report a problem**, drag over the total, type the sentence above and
press **Send**. Answer "€224.40", then use **Correct or add detail** to include the tray. Confirm,
close the widget and select the submitted report under **My bug reports**. Expand **Inspect report**
to see the confirmed summary as JSON.

The [demo script](examples/vite-react/src/demo-model.ts) supplies the order details and steps.
The expected total comes from the shopper's last reply. The order itself stays wrong.

## Run the demo without an API key

Use Node.js 24 LTS and pnpm 12.14.0.

```bash
git clone https://github.com/Jonksar/elicitor.git
cd elicitor
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite. Both the hosted and [local demo](examples/vite-react) use
sample data and keep reports and votes in browser memory. Reloading resets your changes.

## Add Elicitor to your app

The packages aren't published to npm yet. This is the client setup in a workspace with the
packages available:

```tsx
import "@elicitor/react-ui/styles.css";
import { createFetchTransport, Elicitor, ElicitorProvider } from "@elicitor/react-ui";
import type { ReactNode } from "react";

const transport = createFetchTransport("/api/elicitor");

export function App({ children }: { children: ReactNode }) {
  return (
    <ElicitorProvider transport={transport}>
      {children}
      <Elicitor />
    </ElicitorProvider>
  );
}
```

Elicitor handles screen capture, the interview and confirmation. You host the
[report endpoints](docs/quick-start.md), authenticate users and decide how to store and retain
reports. A real model needs server-side provider credentials and may incur usage charges. If the
model is unavailable, Elicitor still saves the original report.

The widget works on React 18 and later; the test suite runs on React 19. It ships English, Estonian,
Finnish and Russian text with [per-key overrides](docs/i18n.md). Use the floating button, attach
[your own trigger](packages/react-ui/README.md), or build your own UI with the
[headless React hooks](packages/react/README.md).

## Roadmap voting

Vote for **Saved baskets** in the [demo](https://jonksar.github.io/elicitor/) to change its count
from 24 to 25. Click again to remove your vote. Shipped items show the final count.

![The demo roadmap groups suggestions by stage, with 24 votes for Saved baskets](docs/assets/roadmap.png)

[Set up roadmap voting](docs/roadmap.md) to group items by stage and let signed-in users vote.
Your server owns the items and votes. The roadmap can run on its own and doesn't call a model.

## What the widget captures

In an integrated app, **Send** sends the original report and capture to your server before the
interview. Confirming approves the summary later. By default, the screenshot covers the **whole
visible viewport**, not just the marked region. The model provider can receive that screenshot.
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
