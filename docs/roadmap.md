# Roadmap

`<Roadmap />` shows the work your product is considering, planning, building and has shipped.
Signed-in users can vote for an item and take their vote back. Each user has one vote per item.
Shipped items show plain-text vote counts without a vote control. Screen readers hear the
localized count, such as "Votes: 9".

The host owns the items, storage and signed-in users. The roadmap uses plain data and makes no
model calls. It shares the widget's stylesheet, theme tokens and language bundles.

## Client

```tsx
import "@elicitor/react-ui/styles.css";
import { createFetchRoadmapTransport, Roadmap } from "@elicitor/react-ui";

const transport = createFetchRoadmapTransport("/api/elicitor", {
  credentials: "include",
});

export function ProductRoadmap() {
  return <Roadmap transport={transport} locale="en" />;
}
```

Inside an `ElicitorProvider`, the roadmap uses the provider's locale and message overrides. It
also works on its own with `locale` and `messages` props. Item titles and descriptions are your
content in the language you choose. Stage names, button labels and notices use the widget's
messages. See [texts and languages](i18n.md).

Stages appear in the order `in_progress`, `planned`, `considering`, `shipped`.
Items within a stage sort by vote count, then title.

The grid uses the roadmap's width, with four columns at 900px or wider, two at 520px or wider,
and one below 520px. In shrink-to-fit layouts, such as inline-blocks or non-stretch flex/grid
items, give the roadmap an explicit width through `className` or use a host layout that stretches
it. Its inline-size containment prevents the contents from supplying an intrinsic width.

Each stage shows a subtitle by default. Set `showStageHints={false}` to hide these subtitles,
or override their text with the `roadmap_<stage>_hint` keys in `messages`.

Descriptions are clamped to three lines. A "Show more" button appears only when the text
overflows that limit. It expands the description and changes to "Show less" to collapse it
again. The button exposes its expanded state and identifies the description it controls.

Votes update optimistically while the request runs, and a failed vote restores the previous
item with an error notice. The server's returned item supplies the final count and viewer vote.

Set `onSuggest` to show a "Suggest something" button that runs your suggestion handler. The host
owns the suggestion flow. Without `onSuggest`, the button is hidden.

For a custom roadmap UI, use `useRoadmap(transport)` from `@elicitor/react`.

## Server

`createFetchRoadmapTransport(baseUrl, options?)` uses two endpoint paths. The options are the
same `fetch`, `headers` and `credentials` options as `createFetchTransport`.

| Method and path                  | Request body | Success response     |
| -------------------------------- | ------------ | -------------------- |
| `GET {base}/roadmap`             | none         | 2xx, `RoadmapItem[]` |
| `PUT {base}/roadmap/:id/vote`    | none         | 2xx, `RoadmapItem`   |
| `DELETE {base}/roadmap/:id/vote` | none         | 2xx, `RoadmapItem`   |

`{base}` is `baseUrl` with trailing slashes removed. The transport encodes the item id with
`encodeURIComponent`. PUT sets the user's vote, and DELETE removes it. Both are idempotent.
Each response includes the current total and `viewerVoted` for the signed-in user.

This Fetch API handler uses `createMemoryRoadmap` for a working in-memory backend. Call it from
your server after verifying the session. Items and votes are lost on restart.

```ts
import { createMemoryRoadmap, isElicitorError } from "@elicitor/core";

const roadmap = createMemoryRoadmap([
  {
    id: "saved-baskets",
    title: "Saved baskets",
    description: "Keep a basket of your regular teas and reorder it in one step.",
    stage: "planned",
    votes: 0,
    viewerVoted: false,
  },
]);

interface VerifiedSession {
  readonly userId: string;
}

const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" },
  });

// The host's session middleware supplies this verified session.
export async function handleRoadmap(
  request: Request,
  session: VerifiedSession | null,
): Promise<Response> {
  if (!session) return json(401, { error: { code: "unauthorized" } });
  const { userId } = session;
  const path = new URL(request.url).pathname;
  if (path === "/api/elicitor/roadmap" && request.method === "GET") {
    return json(200, roadmap.list(userId));
  }

  const match = /^\/api\/elicitor\/roadmap\/([^/]+)\/vote$/.exec(path);
  if (!match || (request.method !== "PUT" && request.method !== "DELETE")) {
    return json(404, { error: { code: "not_found" } });
  }

  let id: string;
  try {
    id = decodeURIComponent(match[1]!);
  } catch {
    return json(400, { error: { code: "invalid" } });
  }
  try {
    return json(200, await roadmap.vote(userId, id, request.method === "PUT"));
  } catch (error) {
    const code = isElicitorError(error) ? error.code : "internal";
    return json(code === "not_found" ? 404 : code === "invalid" ? 400 : 500, {
      error: { code },
    });
  }
}
```

The server decides `viewerVoted` from its verified session and stores votes per signed-in user.
Take the user id from that session. Your backend must return the current `votes` and
`viewerVoted` after each change. Use a uniqueness constraint on user id and item id when you
replace the memory backend with persistent storage. The roadmap can be shared across companies
while each vote belongs to one user.

Errors use `{ "error": { "code": string, "message"?: string } }`. The fetch transport throws
`ElicitorTransportError`, as it does for reports. The memory backend uses `not_found` for unknown
items and `invalid` for a vote change on a shipped item. The handler also returns `invalid` for
malformed ids.

## Curating items

Create and edit roadmap items in your own database, admin page or GitHub sync. The widget reads
and votes on those items. Give each item a stable `id`, a short `title`, a plain-text
`description`, a `stage`, the total `votes` and the server-derived `viewerVoted`. An optional
`url` links to a public issue or post. Use an HTTP(S) URL or a relative link.

For demos and tests, call `createMemoryRoadmap(items, options?)` from `@elicitor/core`. Its
`list(userId)` is synchronous and `vote(userId, id, voted)` returns a promise. Initial `viewerVoted`
flags belong to `options.userId` when supplied.

For an in-browser demo, import `createMemoryRoadmapTransport` from `@elicitor/react/testing`.
It takes `items` and optional `{ userId, delayMs }`, implements `RoadmapTransport`, and exposes
its memory backend as `transport.roadmap`.
