# Elicitor demo (Vite + React)

[Open the live demo](https://jonksar.github.io/elicitor/) or
[run it locally](../../README.md#run-the-demo-without-an-api-key). The order page, report list
and roadmap use in-memory transports from `@elicitor/react/testing`. No report goes to a server
or a model provider. Reload to reset the demo.

In English, mark the total and send "The order total is wrong". The [script](src/demo-model.ts)
uses the sample order for the actual amount and reproduction steps. Answer "€224.40" or type
your own expected total. You can revise that answer before confirming. Other sentences and
languages use the generic scripted assistant.

After confirming, close the widget, select the report under **My bug reports** and expand
**Inspect report** to see the summary JSON without the screenshot or browser context.

From the repository root, run the demo tests with:

```sh
pnpm --filter elicitor-example-vite-react exec vitest run src/demo-model.test.ts
```

The top bar switches the language (en, et, fi, ru), the colour scheme, and whether you act as the
reports' owner (a non-owner sees the thread without reply, confirm or withdraw).

`server.example.ts` is not used by the demo. It shows the real backend in a few lines: Node's
`http` module serving the REST shape that `createFetchTransport` speaks, with `createIntake`,
`anthropicModel()` and `createMemoryStore()`.
