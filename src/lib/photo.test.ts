import { describe, expect, it } from "vitest";
import { MAX_PHOTO_BYTES, MAX_PHOTOS, problemCategories } from "@/data/photo";
import { daysAfterSowing, parseCaseInput, parseReading, parseReview, readingSchema } from "./photo";
import { memoryPhotoStore } from "./photoStore";

const reading = {
  photo_quality: "good",
  summary_en: "Yellowing older leaves.",
  summary_ms: "Daun tua menguning.",
  problems: [
    { category: "nutrient", name_en: "Nitrogen deficiency", name_ms: "Kekurangan nitrogen", likelihood: "medium", signs_en: "Pale lower leaves", signs_ms: "Daun bawah pucat" },
  ],
  check_in_field_en: ["Compare with a healthy patch"],
  check_in_field_ms: ["Bandingkan dengan kawasan yang sihat"],
};

describe("parseReading", () => {
  it("accepts a reading that fits the schema", () => {
    expect(parseReading(reading)).toEqual(reading);
  });

  it("rejects unknown categories, likelihoods and missing fields", () => {
    expect(parseReading({ ...reading, problems: [{ ...reading.problems[0], category: "spray" }] })).toBeNull();
    expect(parseReading({ ...reading, problems: [{ ...reading.problems[0], likelihood: "certain" }] })).toBeNull();
    expect(parseReading({ ...reading, summary_ms: undefined })).toBeNull();
    expect(parseReading("text")).toBeNull();
  });

  it("caps the number of problems and field checks", () => {
    const many = parseReading({ ...reading, problems: Array(9).fill(reading.problems[0]), check_in_field_en: Array(9).fill("x") })!;
    expect(many.problems).toHaveLength(5);
    expect(many.check_in_field_en).toHaveLength(6);
  });

  it("schema categories match the config", () => {
    expect(readingSchema.properties.problems.items.properties.category.enum).toEqual(problemCategories.map((c) => c.id));
  });
});

describe("parseCaseInput", () => {
  const photo = { mime: "image/jpeg", size: 1000 };
  it("needs a growth stage and 1 to MAX_PHOTOS small images", () => {
    expect(parseCaseInput({ growthStage: "tillering", note: " yellow ", photos: [photo] })).toEqual({ ok: true, growthStage: "tillering", note: "yellow" });
    expect(parseCaseInput({ growthStage: "x", note: "", photos: [] })).toEqual({ ok: false, errors: ["growthStage", "photos"] });
    expect(parseCaseInput({ growthStage: "tillering", note: "", photos: Array(MAX_PHOTOS + 1).fill(photo) })).toEqual({ ok: false, errors: ["photos"] });
    expect(parseCaseInput({ growthStage: "tillering", note: "", photos: [{ mime: "application/pdf", size: 10 }] })).toEqual({ ok: false, errors: ["photos"] });
    expect(parseCaseInput({ growthStage: "tillering", note: "", photos: [{ mime: "image/jpeg", size: MAX_PHOTO_BYTES + 1 }] })).toEqual({ ok: false, errors: ["photos"] });
  });
});

describe("parseReview", () => {
  it("needs both the confirmed problem and the IPM advice", () => {
    expect(parseReview({ officerDiagnosis: " N deficiency ", ipmAdvice: "Monitor" })).toEqual({ ok: true, officerDiagnosis: "N deficiency", ipmAdvice: "Monitor" });
    expect(parseReview({ officerDiagnosis: "", ipmAdvice: null })).toEqual({ ok: false, errors: ["officerDiagnosis", "ipmAdvice"] });
  });
});

describe("daysAfterSowing", () => {
  it("counts whole days, or null before sowing or with no record", () => {
    expect(daysAfterSowing("2026-11-01", "2026-12-09")).toBe(38);
    expect(daysAfterSowing("2026-12-10", "2026-12-09")).toBeNull();
    expect(daysAfterSowing(null, "2026-12-09")).toBeNull();
  });
});

describe("memory photo store", () => {
  it("adds, reviews and removes a case", async () => {
    const store = memoryPhotoStore();
    await store.add("P", { growthStage: "tillering", daysAfterSowing: 30, note: "", photos: [{ mime: "image/jpeg", data: "AA==" }], aiStatus: "no_key", reading: null });
    const [c] = await store.list("P");
    expect(c.status).toBe("new");
    await store.review("P", c.id, "N deficiency", "Apply split N");
    expect((await store.list("P"))[0]).toMatchObject({ status: "reviewed", officerDiagnosis: "N deficiency" });
    await store.remove("P", c.id);
    expect(await store.list("P")).toEqual([]);
  });
});
