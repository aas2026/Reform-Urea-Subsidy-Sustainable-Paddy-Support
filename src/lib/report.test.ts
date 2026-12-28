import { describe, expect, it } from "vitest";
import { MAX_REPORT_BYTES } from "@/data/report";
import { cleanName, readReport } from "./report";
import { memorySoilStore } from "./soilStore";
import { memoryStore } from "./cropStore";

const pdf = (name = "lab.pdf", size = 20) => {
  const b = new Uint8Array(size);
  b.set(new TextEncoder().encode("%PDF-1.7"));
  return new File([b], name, { type: "application/pdf" });
};

describe("readReport", () => {
  it("treats no file as no report", async () => {
    expect(await readReport(null)).toBeNull();
    expect(await readReport(new File([], ""))).toBeNull();
  });
  it("reads a PDF", async () => {
    const r = await readReport(pdf());
    expect(r).toMatchObject({ name: "lab.pdf", mime: "application/pdf" });
  });
  it("refuses a file that only claims to be a PDF, and one that is too big", async () => {
    expect(await readReport(new File(["<script>"], "x.pdf", { type: "application/pdf" }))).toBe("invalid");
    expect(await readReport(pdf("big.pdf", MAX_REPORT_BYTES + 1))).toBe("invalid");
  });
  it("cleans file names", () => {
    expect(cleanName('a/b"c\r\n.pdf')).toBe("a_b_c__.pdf");
    expect(cleanName("")).toBe("report");
  });
});

describe("reports in the stores", () => {
  const file = { name: "lab.pdf", mime: "application/pdf", data: "JVBERi0=" };
  it("keeps a soil report with its test and drops it on removal", async () => {
    const store = memorySoilStore();
    await store.add("p", { sampleDate: "2026-11-20", lab: "", pH: 5, organicMatter: null, availableP: 10, exchangeableK: 0.2 }, file);
    const [t] = await store.list("p");
    expect(t.reportName).toBe("lab.pdf");
    expect(await store.report("p", t.id)).toEqual(file);
    expect(await store.report("other", t.id)).toBeNull();
    await store.remove("p", t.id);
    expect(await store.report("p", t.id)).toBeNull();
  });
  it("keeps a season's report when it is saved again without one", async () => {
    const store = memoryStore();
    const s = { seasonType: "main" as const, year: 2026, sowingDate: "2026-09-01", variety: "MR297", expectedHarvest: "2026-12-23", yieldTHa: null };
    await store.save("p", s, file);
    await store.save("p", { ...s, yieldTHa: 6 });
    const [row] = await store.list("p");
    expect(row).toMatchObject({ yieldTHa: 6, reportName: "lab.pdf" });
  });
});
