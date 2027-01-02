/** Pure checks for attached report files (ARCHITECTURE.md section 13.6). */
import { MAX_REPORT_BYTES, REPORT_TYPES } from "@/data/report";

export type ReportFile = { name: string; mime: string; /** base64 */ data: string };

const startsWith = (b: Uint8Array, sig: number[], at = 0) => sig.every((x, i) => b[at + i] === x);

/** The file type its first bytes show, so a renamed file is refused. */
export function sniffType(b: Uint8Array): (typeof REPORT_TYPES)[number] | null {
  if (startsWith(b, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "application/pdf"; // %PDF-
  if (startsWith(b, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(b, [0x89, 0x50, 0x4e, 0x47])) return "image/png";
  if (startsWith(b, [0x52, 0x49, 0x46, 0x46]) && startsWith(b, [0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  return null;
}

/** A short, safe file name for display and download. */
export function cleanName(name: string): string {
  const cleaned = name.replace(/[\u0000-\u001f\u007f"\\/<>:|?*]/g, "_").trim();
  return cleaned.slice(-100) || "report";
}

/** Reads the optional form file: null when none was chosen, "invalid" when it is refused. */
export async function readReport(value: unknown): Promise<ReportFile | null | "invalid"> {
  if (!(value instanceof File) || value.size === 0) return null;
  if (value.size > MAX_REPORT_BYTES) return "invalid";
  const bytes = new Uint8Array(await value.arrayBuffer());
  const mime = sniffType(bytes);
  if (!mime) return "invalid";
  return { name: cleanName(value.name), mime, data: Buffer.from(bytes).toString("base64") };
}
