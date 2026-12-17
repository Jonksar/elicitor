import type { CreateReportInput, ReportDetail } from "@elicitor/react";
import { createMemoryTransport, type MemoryTransport } from "@elicitor/react/testing";
import { describe, expect, it } from "vitest";
import { createDemoModel } from "./demo-model.ts";
import { inspectableSummary } from "./inspect.ts";

const SCREENSHOT = "iVBORw0KGgoSCREENSHOT";
const USER_AGENT = "DemoAgent/1.0 secret-token-abc";

const input = (sentence: string, language = "en"): CreateReportInput => ({
  sentence,
  route: "/orders/10482",
  regionText: ["Total", "€182.40"],
  context: {
    language,
    viewport: { width: 1280, height: 800 },
    userAgent: USER_AGENT,
    bundleId: "demo",
    requestLog: [],
    consoleErrors: [],
  },
  screenshotPng: SCREENSHOT,
});

const start = async (
  transport: MemoryTransport,
  sentence: string,
  language?: string,
): Promise<ReportDetail> => {
  const { id } = await transport.create(input(sentence, language));
  return transport.get(id);
};

const lastAgentMessage = (report: ReportDetail): string =>
  report.messages.filter((message) => message.author === "agent").at(-1)?.body ?? "";

describe("demo model for the order total sentence", () => {
  it.each(["The order total is wrong.", "The order total is wrong"])(
    "summarises %j with order 10482 details and the reporter's reply as expected",
    async (sentence) => {
      const transport = createMemoryTransport({ model: createDemoModel() });
      const opened = await start(transport, sentence);
      expect(lastAgentMessage(opened)).toMatch(/order 10482/i);
      expect(opened.pendingSummary).toBeNull();

      const answered = await transport.reply(opened.id, "It should be €224.40");

      const summary = answered.pendingSummary;
      expect(summary?.kind).toBe("figure");
      expect(summary?.expected).toBe("It should be €224.40");
      expect(summary?.actual).toContain("€182.40");
      expect(summary?.actual).toContain("10482");
      expect(summary?.steps.length).toBeGreaterThanOrEqual(2);
      expect(summary?.steps.join(" ")).toContain("10482");
      expect(summary?.publicSummary).not.toContain("10482");
      expect(lastAgentMessage(answered)).toContain("It should be €224.40");
    },
  );

  it("keeps the reporter's latest correction as expected, through confirmation", async () => {
    const transport = createMemoryTransport({ model: createDemoModel() });
    const opened = await start(transport, "The order total is wrong.");
    await transport.reply(opened.id, "€200");
    const corrected = await transport.reply(opened.id, "No, it should be €224.40 with the tray");
    expect(corrected.pendingSummary?.expected).toBe("No, it should be €224.40 with the tray");

    const confirmed = await transport.confirm(opened.id, corrected.pendingSummarySeq ?? -1);

    expect(confirmed.status).toBe("submitted");
    expect(confirmed.summary?.expected).toBe("No, it should be €224.40 with the tray");
    expect(confirmed.summary?.actual).toContain("€182.40");
  });

  it("leaves other sentences to the core fake model", async () => {
    const transport = createMemoryTransport({ model: createDemoModel() });
    const opened = await start(transport, "The tray photo is blurry");
    expect(lastAgentMessage(opened)).toBe("What should be shown there instead?");

    const answered = await transport.reply(opened.id, "A sharp photo");

    expect(answered.pendingSummary?.kind).toBe("other");
    expect(answered.pendingSummary?.actual).toBe("The tray photo is blurry");
  });

  it("leaves the sentence in another language to the core fake model", async () => {
    const transport = createMemoryTransport({ model: createDemoModel() });
    const opened = await start(transport, "The order total is wrong.", "et");
    expect(lastAgentMessage(opened)).toBe("Mis peaks seal õigesti olema?");
  });
});

describe("inspectableSummary", () => {
  it("is null until the reporter confirms a summary", async () => {
    const transport = createMemoryTransport({ model: createDemoModel() });
    const opened = await start(transport, "The order total is wrong.");
    const pending = await transport.reply(opened.id, "€224.40");

    expect(inspectableSummary(null)).toBeNull();
    expect(inspectableSummary(pending)).toBeNull();
  });

  it("shows the confirmed summary of a report opened again from the list, without capture data", async () => {
    const transport = createMemoryTransport({ model: createDemoModel() });
    const opened = await start(transport, "The order total is wrong.");
    const pending = await transport.reply(opened.id, "€224.40");
    await transport.confirm(opened.id, pending.pendingSummarySeq ?? -1);

    const [listed] = await transport.list();
    const reopened = await transport.get(listed?.id ?? "");
    const json = inspectableSummary(reopened);

    expect(json && JSON.parse(json)).toEqual(reopened.summary);
    expect(json).not.toContain(SCREENSHOT);
    expect(json).not.toContain(USER_AGENT);
    expect(json).not.toContain("viewport");
  });
});
