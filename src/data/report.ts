/** Report files attached to soil tests and crop seasons (ARCHITECTURE.md section 13.6). */
export const REPORT_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"] as const;
/** Kept under the Server Action body limit in next.config.ts (4 MB). */
export const MAX_REPORT_MB = 3;
export const MAX_REPORT_BYTES = MAX_REPORT_MB * 1024 * 1024;
/** Longest side a photographed report is shrunk to, in pixels; large enough to read. */
export const REPORT_RESIZE_PX = 2200;
