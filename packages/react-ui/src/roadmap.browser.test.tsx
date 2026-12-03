import "./styles.css";
import { createMemoryRoadmapTransport, createMemoryTransport } from "@elicitor/react/testing";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { Roadmap, type RoadmapItem, type RoadmapTransport } from "./index.ts";
import { deferred, TestProvider } from "./test-helpers.tsx";

const item = (overrides: Partial<RoadmapItem> = {}): RoadmapItem => ({
  id: "exports",
  title: "Export reports",
  description: "Download your reports as a spreadsheet.",
  stage: "planned",
  votes: 2,
  viewerVoted: false,
  ...overrides,
});

function SuggestionHost() {
  const [suggesting, setSuggesting] = useState(false);
  const [transport] = useState(() => createMemoryRoadmapTransport());
  return (
    <>
      <Roadmap transport={transport} onSuggest={() => setSuggesting(true)} />
      {suggesting && <p>Tell us your idea</p>}
    </>
  );
}

describe("<Roadmap />", () => {
  it("works without a provider, groups by stage and sorts by votes then title", async () => {
    await render(
      <Roadmap
        transport={createMemoryRoadmapTransport([
          item({ id: "low", title: "Low votes", votes: 1, url: "mailto:shop@example.com" }),
          item({ id: "z", title: "Zulu", votes: 4 }),
          item({ id: "a", title: "Alpha", votes: 4, url: "https://example.com/alpha" }),
          item({ id: "active", title: "Active work", stage: "in_progress" }),
          item({ id: "idea", title: "An idea", stage: "considering" }),
          item({ id: "done", title: "Done work", stage: "shipped" }),
        ])}
      />,
    );
    await expect.element(page.getByRole("heading", { name: "Planned (3)" })).toBeVisible();
    expect(
      page
        .getByRole("heading")
        .elements()
        .slice(1)
        .map((node) => node.textContent),
    ).toEqual([
      "In progress (1)",
      "Active work",
      "Planned (3)",
      "Alpha",
      "Zulu",
      "Low votes",
      "Considering (1)",
      "An idea",
      "Shipped (1)",
      "Done work",
    ]);
    await expect
      .element(page.getByRole("link", { name: "Details for Alpha" }))
      .toHaveAttribute("href", "https://example.com/alpha");
    expect(page.getByRole("link", { name: "Details for Low votes" }).elements()).toHaveLength(0);
    expect(page.getByRole("button", { name: "Vote for Done work" }).elements()).toHaveLength(0);
  });

  it("shows a shipped item's count as plain text with the screen-reader count", async () => {
    await render(
      <Roadmap
        transport={createMemoryRoadmapTransport([
          item({ id: "done", title: "Done work", stage: "shipped", votes: 9 }),
        ])}
      />,
    );
    const shipped = page.getByRole("region", { name: "Shipped (1)" });
    await expect.element(shipped.getByRole("heading", { name: "Done work" })).toBeVisible();
    expect(shipped.getByRole("button").elements()).toHaveLength(0);
    const tally = shipped.element().querySelector(".el-roadmap-tally");
    expect(tally?.textContent).toBe("9Votes: 9");
    expect(tally?.querySelector("svg")).toBeNull();
    await expect.element(shipped.getByText("Votes: 9")).toBeInTheDocument();
  });

  it("draws the vote arrow as an SVG chevron, not a text glyph", async () => {
    await render(<Roadmap transport={createMemoryRoadmapTransport([item()])} />);
    const toggle = page.getByRole("button", { name: "Vote for Export reports", exact: true });
    await expect.element(toggle).toBeVisible();
    const svg = toggle.element().querySelector("svg");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(toggle.element().textContent).not.toContain("↑");
    expect(toggle.element().textContent).toBe("2Votes: 2");
  });

  it("describes each stage with a subtitle the host can override or hide", async () => {
    const transport = createMemoryRoadmapTransport([item()]);
    const { rerender } = await render(
      <Roadmap transport={transport} messages={{ roadmap_planned_hint: "Up next" }} />,
    );
    await expect
      .element(page.getByRole("region", { name: "Planned (1)" }))
      .toHaveAccessibleDescription("Up next");
    await expect
      .element(page.getByRole("region", { name: "In progress (0)" }))
      .toHaveAccessibleDescription("Actively being built");
    await expect.element(page.getByText("Being weighed")).toBeVisible();
    await expect.element(page.getByText("Available now", { exact: true })).toBeVisible();

    await rerender(<Roadmap transport={transport} showStageHints={false} />);
    await expect.element(page.getByText("Up next")).not.toBeInTheDocument();
    expect(page.getByText("Coming next").elements()).toHaveLength(0);
    await expect
      .element(page.getByRole("region", { name: "Planned (1)" }))
      .not.toHaveAccessibleDescription();
  });

  it("clamps a long description to three lines with a show more toggle", async () => {
    const long = Array.from({ length: 12 }, (_, i) => `Line ${i + 1} of a long description.`).join(
      "\n",
    );
    await render(
      <div style={{ width: 1024 }}>
        <Roadmap
          transport={createMemoryRoadmapTransport([
            item({ id: "long", title: "Long one", description: long, votes: 5 }),
            item({ id: "short", title: "Short one", description: "Brief." }),
          ])}
        />
      </div>,
    );
    const text = page.getByText("Line 1 of", { exact: false });
    await expect.element(text).toBeVisible();
    const paragraph = text.element() as HTMLElement;
    const lineHeight = Number.parseFloat(getComputedStyle(paragraph).lineHeight);
    expect(paragraph.clientHeight).toBeLessThanOrEqual(Math.ceil(lineHeight * 3) + 1);

    const more = page.getByRole("button", { name: "Show more" });
    await expect.element(more).toHaveAttribute("aria-expanded", "false");
    await expect.element(more).toHaveAttribute("aria-controls", paragraph.id);
    await expect.element(more).toHaveAccessibleDescription("Long one");
    expect(page.getByRole("button", { name: /Show (more|less)/ }).elements()).toHaveLength(1);

    await userEvent.click(more);
    const less = page.getByRole("button", { name: "Show less" });
    await expect.element(less).toHaveAttribute("aria-expanded", "true");
    expect(paragraph.clientHeight).toBeGreaterThan(lineHeight * 10);
    await userEvent.click(less);
    await expect
      .element(page.getByRole("button", { name: "Show more" }))
      .toHaveAttribute("aria-expanded", "false");
    expect(paragraph.clientHeight).toBeLessThanOrEqual(Math.ceil(lineHeight * 3) + 1);
  });

  it("keeps every stage in fixed order and an accessible name without the title", async () => {
    await render(
      <Roadmap
        transport={createMemoryRoadmapTransport([
          item(),
          item({ id: "idea", title: "An idea", stage: "considering" }),
          item({ id: "done", title: "Done work", stage: "shipped" }),
        ])}
        showTitle={false}
      />,
    );
    await expect.element(page.getByRole("region", { name: "Roadmap", exact: true })).toBeVisible();
    await expect.element(page.getByRole("heading", { name: "Planned (1)" })).toBeVisible();
    expect(page.getByRole("heading", { level: 2 }).elements()).toHaveLength(0);
    expect(
      page
        .getByRole("heading", { level: 3 })
        .elements()
        .map((node) => node.textContent),
    ).toEqual(["In progress (0)", "Planned (1)", "Considering (1)", "Shipped (1)"]);
    await expect.element(page.getByText("An idea", { exact: true })).toBeVisible();
    expect(page.getByRole("button", { name: "Suggest something" }).elements()).toHaveLength(0);
  });

  it("toggles a vote and reads back the server count", async () => {
    const transport = createMemoryRoadmapTransport([item()]);
    await render(<Roadmap transport={transport} />);
    const toggle = page.getByRole("button", { name: "Vote for Export reports", exact: true });
    await expect.element(toggle).toHaveAttribute("aria-pressed", "false");
    await expect.element(toggle).toHaveAccessibleDescription("Votes: 2");
    await userEvent.click(toggle);
    await expect.element(toggle).toHaveAttribute("aria-pressed", "true");
    await expect.element(toggle).toBeEnabled();
    await expect.element(toggle).toHaveAccessibleDescription("Votes: 3");
    expect((await transport.list())[0]?.viewerVoted).toBe(true);
    await userEvent.click(toggle);
    await expect.element(toggle).toHaveAttribute("aria-pressed", "false");
    await expect.element(toggle).toBeEnabled();
    await expect.element(toggle).toHaveAccessibleDescription("Votes: 2");
    expect((await transport.list())[0]?.votes).toBe(2);
  });

  it("disables a pending optimistic vote and rolls it back with an error notice", async () => {
    const held = deferred<void>();
    const transport: RoadmapTransport = {
      list: async () => [item()],
      vote: async () => {
        await held.promise;
        throw new Error("offline");
      },
    };
    await render(<Roadmap transport={transport} />);
    const toggle = page.getByRole("button", { name: "Vote for Export reports", exact: true });
    await userEvent.click(toggle);
    await expect.element(toggle).toHaveAttribute("aria-pressed", "true");
    await expect.element(toggle).toHaveAccessibleDescription("Votes: 3");
    await expect.element(toggle).toBeDisabled();
    await expect.element(toggle).toHaveAttribute("aria-busy", "true");
    held.resolve(undefined);
    await expect
      .element(page.getByRole("alert"))
      .toHaveTextContent("Could not save your vote. Try again.");
    await expect.element(toggle).toHaveAttribute("aria-pressed", "false");
    await expect.element(toggle).toHaveAccessibleDescription("Votes: 2");
    await expect.element(toggle).toBeEnabled();
  });

  it("shows loading, then the localized empty state", async () => {
    const held = deferred<ReadonlyArray<RoadmapItem>>();
    await render(
      <Roadmap transport={{ list: () => held.promise, vote: async () => item() }} locale="et-EE" />,
    );
    await expect.element(page.getByRole("status")).toHaveTextContent("Laadin…");
    held.resolve([]);
    await expect.element(page.getByText("Arendusplaanis pole veel ühtegi ideed.")).toBeVisible();
    await expect.element(page.getByRole("heading", { name: "Arendusplaan" })).toBeVisible();
  });

  it("lets the host render an error and falls back to the retry notice", async () => {
    let attempts = 0;
    const transport: RoadmapTransport = {
      list: async () => {
        attempts += 1;
        if (attempts <= 2) throw new Error(attempts === 1 ? "custom" : "offline");
        return [item()];
      },
      vote: async () => item(),
    };
    await render(
      <Roadmap
        transport={transport}
        renderError={(error, retry) =>
          error instanceof Error && error.message === "custom" ? (
            <button type="button" onClick={retry}>
              Roadmap unavailable, retry
            </button>
          ) : null
        }
      />,
    );
    await userEvent.click(page.getByRole("button", { name: "Roadmap unavailable, retry" }));
    await expect
      .element(page.getByRole("alert").getByText("Could not load the roadmap."))
      .toBeVisible();
    await userEvent.click(page.getByRole("button", { name: "Try again" }));
    await expect.element(page.getByRole("heading", { name: "Export reports" })).toBeVisible();
  });

  it("disables retained items while a reload is pending", async () => {
    const held = deferred<ReadonlyArray<RoadmapItem>>();
    let loaded = false;
    const transport: RoadmapTransport = {
      list: async () => {
        if (loaded) return held.promise;
        loaded = true;
        return [item()];
      },
      vote: async () => {
        throw new Error("offline");
      },
    };
    await render(
      <Roadmap
        transport={transport}
        renderError={(_, retry) => (
          <button type="button" onClick={retry}>
            Reload roadmap
          </button>
        )}
      />,
    );
    const toggle = page.getByRole("button", { name: "Vote for Export reports", exact: true });
    await userEvent.click(toggle);
    await userEvent.click(page.getByRole("button", { name: "Reload roadmap" }));
    await expect.element(page.getByRole("heading", { name: "Export reports" })).toBeVisible();
    await expect.element(toggle).toBeDisabled();
    held.resolve([item({ votes: 7 })]);
    await expect.element(toggle).toBeEnabled();
    await expect.element(toggle).toHaveAccessibleDescription("Votes: 7");
  });

  it("uses the provider's locale and overrides ahead of the component's props", async () => {
    await render(
      <TestProvider
        transport={createMemoryTransport()}
        locale="fi"
        messages={{ roadmap: "Our plans", roadmapVote: "Support {title}" }}
      >
        <Roadmap
          transport={createMemoryRoadmapTransport([item()])}
          locale="ru"
          messages={{ roadmap: "Ignored" }}
        />
      </TestProvider>,
    );
    await expect.element(page.getByRole("heading", { name: "Our plans" })).toBeVisible();
    await expect.element(page.getByRole("heading", { name: "Suunniteltu (1)" })).toBeVisible();
    await expect
      .element(page.getByRole("button", { name: "Support Export reports" }))
      .toBeVisible();
  });

  it("lets the host handle a suggestion", async () => {
    await render(<SuggestionHost />);
    await userEvent.click(page.getByRole("button", { name: "Suggest something" }));
    await expect.element(page.getByText("Tell us your idea")).toBeVisible();
  });

  it("lays stages out in columns and stacks them in a 360px host", async () => {
    await render(
      <div style={{ width: 1024 }} data-testid="roadmap-host">
        <Roadmap
          transport={createMemoryRoadmapTransport([
            item({
              title: "A".repeat(160),
              description: "LongDescription".repeat(30),
              url: "#details",
            }),
          ])}
          colorScheme="dark"
        />
      </div>,
    );
    const title = page.getByRole("heading", { name: "A".repeat(160), exact: true });
    await expect.element(title).toBeVisible();
    const stage = (name: string) => page.getByRole("region", { name, exact: true }).element();
    const started = stage("In progress (0)");
    const planned = stage("Planned (1)");
    const considering = stage("Considering (0)");
    const shipped = stage("Shipped (0)");
    const top = (node: Element) => node.getBoundingClientRect().top;
    const left = (node: Element) => node.getBoundingClientRect().left;
    // Wide: all four stages on one row.
    expect([planned, considering, shipped].map(top)).toEqual([
      top(started),
      top(started),
      top(started),
    ]);
    expect(left(started)).toBeLessThan(left(planned));
    expect(left(considering)).toBeLessThan(left(shipped));

    // Mid width: two by two, so "Shipped" never sits alone on a row.
    const host = page.getByTestId("roadmap-host").element() as HTMLElement;
    host.style.width = "700px";
    await expect.poll(() => top(considering)).toBeGreaterThan(top(started));
    expect(top(planned)).toBe(top(started));
    expect(top(shipped)).toBe(top(considering));
    expect(left(considering)).toBe(left(started));
    expect(left(shipped)).toBe(left(planned));

    host.style.width = "360px";
    await expect.poll(() => left(planned)).toBe(left(started));
    expect(started.getBoundingClientRect().left).toBe(planned.getBoundingClientRect().left);
    expect(started.getBoundingClientRect().top).toBeLessThan(planned.getBoundingClientRect().top);
    expect(host.scrollWidth).toBeLessThanOrEqual(host.clientWidth);
    const roadmap = page.getByRole("region", { name: "Roadmap", exact: true }).element();
    expect(roadmap.getAttribute("data-elicitor-scheme")).toBe("dark");
    expect(getComputedStyle(title.element()).color).toBe("rgb(236, 236, 241)");
  });
});
