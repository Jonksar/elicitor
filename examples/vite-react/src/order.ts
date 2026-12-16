// The demo's order. The page renders it and the demo model describes it, from the same data.

export interface Line {
  readonly sku: string;
  readonly item: string;
  readonly quantity: number;
  readonly unitPrice: number;
}

export const ORDER_ID: string = "10482";

export const ORDER: ReadonlyArray<Line> = [
  { sku: "TB-210", item: "Ceramic teapot, 1.2 l", quantity: 2, unitPrice: 34.5 },
  { sku: "CP-044", item: "Stoneware cup", quantity: 6, unitPrice: 9.9 },
  { sku: "LF-118", item: "Loose leaf sampler", quantity: 3, unitPrice: 18.0 },
  { sku: "TR-007", item: "Oak serving tray", quantity: 1, unitPrice: 42.0 },
];

// The bug to report: the shown total ignores one line (the real sum is 224.40).
export const SHOWN_TOTAL = 182.4;

export const money: Intl.NumberFormat = new Intl.NumberFormat("en", {
  style: "currency",
  currency: "EUR",
});

export const lineAmount = (line: Line): number => line.quantity * line.unitPrice;
