/**
 * Every fixed piece of text on the site, in English and Bahasa Melayu.
 * Activity and category names live with their points in src/data/scorecard.ts.
 *
 * Bahasa Melayu wording is a draft. Check agricultural terms with the
 * supervisor or an IADA officer before presenting.
 */

import type { BandId } from "@/data/scorecard";

export type Lang = "en" | "ms";
export const LANGS: Lang[] = ["en", "ms"];

export type Bilingual = Record<Lang, string>;

const en = {
  appName: "My Paddy Field",
  langLabel: "Language",
  // sign in
  signInTitle: "Sign in to My Paddy Field",
  signInSub: "For IADA Seberang Perak field officers.",
  emailLabel: "Email or staff ID",
  passwordLabel: "Password",
  signInButton: "Sign in",
  signingIn: "Signing in…",
  signInError: "That email and password don't match. Check them and try again.",
  needAccess: "Need access? Ask your supervisor.",
  demoHintA: "Demo account:",
  demoHintB: "with password",
  demoFoot: "Demo system. All farmer, plot and season details are fictional.",
  // app bar
  signedInAs: "Signed in as",
  signOut: "Sign out",
  // score card
  totalScore: "Total score",
  bandLabel: "Practice band",
  bandStrong: "Strong practice",
  bandGood: "Good practice",
  bandDeveloping: "Developing practice",
  bandStarting: "Getting started",
  bandNote: "Describes farming practice only. Not an eligibility decision.",
  demoNotice:
    "Demo score. Category weights follow the capstone slide; activity points are proposed demo defaults to be confirmed with the pilot team.",
  profileLabel: "Farmer, plot and season",
  farmer: "Farmer",
  fictional: "(fictional)",
  farmerId: "Farmer ID",
  plotId: "Plot ID",
  plot: "Plot",
  plotBlock: "Block B (sample)",
  season: "Season",
  area: "Scheme area",
  // "How the score works" panel. Numbers are never typed here: {placeholders}
  // are filled from src/data/scorecard.ts and src/lib/score.ts.
  howTitle: "How the score works",
  howEarn: "Each ticked activity earns its full points. An unticked activity earns no points.",
  howSum:
    "A category subtotal is the sum of its earned points. The total is the sum of the {count} category subtotals, out of {max}.",
  howSource:
    "Category weights come from the capstone slide. Activity points and rating bands are proposed demo defaults, to be confirmed with the pilot team.",
  howPointsHeading: "Points for each activity",
  howActivity: "Activity",
  howPoints: "Points",
  howCategoryMax: "Category subtotal (maximum)",
  howTotalMax: "Total (maximum)",
  howBandsHeading: "Practice bands",
  howBand: "Band",
  howRange: "Total score",
  howRangeValue: "{min} to {max}",
  howNotDecision:
    "This is a score of activity completion. It is not an eligibility decision, and it does not measure yield or income values.",
  points: "points",
  reset: "Reset",
  footer: "Sample data only. Selections reset on reload. All farmer, plot and season details are fictional.",
  // not found and error
  notFoundTitle: "Page not found",
  notFoundText: "This demo has only one page: the My Paddy Field score card.",
  notFoundLink: "Go to the score card",
  errorTitle: "Something went wrong",
  errorText: "The score card could not load. Your selections were not saved anywhere.",
  tryAgain: "Try again",
  // category guidance from the slide (not scored)
  guidanceLabel: "Guidance (not scored)",
  // print summary (browser print, ARCHITECTURE.md section 7)
  printButton: "Print summary",
  printHint: "To keep a PDF, choose \"Save as PDF\" in the print window.",
  printUnavailable: "Printing is not available in this browser. Open the page in Chrome, Edge or Safari to print or save a PDF.",
  printTitle: "Score card summary",
  printCategory: "Category",
  printTicked: "Ticked activities",
  printSubtotal: "Subtotal",
  printNoneTicked: "None ticked",
  printTotal: "Total",
  printedBy: "Printed by",
  printedOn: "on",
  printFoot: "Fictional sample data. Nothing on this page was saved or sent.",
  // redesign: hero, breakdown infographic, Test → Recycle → Reward (ARCHITECTURE.md section 7.2)
  heroSub: "Tick each practice completed this season and watch the field grow.",
  breakdownTitle: "Score breakdown",
  breakdownLead: "Each block is one category, sized by its weight. It fills as points are earned.",
  pathLabel: "Test, Recycle, Reward",
  pathTest: "Test:",
  pathTestText: "a soil test and pH guide the fertiliser rate.",
  pathRecycle: "Recycle:",
  pathRecycleText: "straw is broken down, never burned.",
  pathReward: "Reward:",
  pathRewardText: "practice is shown as a clear score out of {max}.",
};

export type Key = keyof typeof en;

const ms: Record<Key, string> = {
  appName: "My Paddy Field",
  langLabel: "Bahasa",
  signInTitle: "Log masuk ke My Paddy Field",
  signInSub: "Untuk pegawai lapangan IADA Seberang Perak.",
  emailLabel: "E-mel atau ID kakitangan",
  passwordLabel: "Kata laluan",
  signInButton: "Log masuk",
  signingIn: "Sedang log masuk…",
  signInError: "E-mel dan kata laluan tidak sepadan. Sila semak dan cuba lagi.",
  needAccess: "Perlukan akses? Hubungi penyelia anda.",
  demoHintA: "Akaun demo:",
  demoHintB: "dengan kata laluan",
  demoFoot: "Sistem demo. Semua butiran petani, plot dan musim adalah rekaan.",
  signedInAs: "Log masuk sebagai",
  signOut: "Log keluar",
  totalScore: "Jumlah skor",
  bandLabel: "Tahap amalan",
  bandStrong: "Amalan kukuh",
  bandGood: "Amalan baik",
  bandDeveloping: "Amalan sedang berkembang",
  bandStarting: "Peringkat awal",
  bandNote: "Menggambarkan amalan pertanian sahaja. Bukan keputusan kelayakan.",
  demoNotice:
    "Skor demo. Wajaran kategori mengikut slaid capstone; mata aktiviti ialah nilai demo cadangan yang perlu disahkan oleh pasukan projek rintis.",
  profileLabel: "Petani, plot dan musim",
  farmer: "Petani",
  fictional: "(rekaan)",
  farmerId: "ID petani",
  plotId: "ID plot",
  plot: "Plot",
  plotBlock: "Blok B (contoh)",
  season: "Musim",
  area: "Kawasan skim",
  howTitle: "Cara skor dikira",
  howEarn: "Setiap aktiviti yang ditandakan mendapat mata penuh. Aktiviti yang tidak ditandakan tidak mendapat mata.",
  howSum:
    "Subjumlah kategori ialah jumlah mata yang diperoleh dalam kategori itu. Jumlah skor ialah jumlah {count} subjumlah kategori, daripada {max}.",
  howSource:
    "Wajaran kategori diambil daripada slaid capstone. Mata aktiviti dan tahap amalan ialah nilai demo cadangan yang perlu disahkan oleh pasukan projek rintis.",
  howPointsHeading: "Mata bagi setiap aktiviti",
  howActivity: "Aktiviti",
  howPoints: "Mata",
  howCategoryMax: "Subjumlah kategori (maksimum)",
  howTotalMax: "Jumlah (maksimum)",
  howBandsHeading: "Tahap amalan",
  howBand: "Tahap",
  howRange: "Jumlah skor",
  howRangeValue: "{min} hingga {max}",
  howNotDecision:
    "Ini ialah skor pelaksanaan aktiviti. Ia bukan keputusan kelayakan, dan ia tidak mengukur nilai hasil tuaian atau pendapatan.",
  points: "mata",
  reset: "Set semula",
  footer:
    "Data contoh sahaja. Pilihan dikosongkan apabila halaman dimuat semula. Semua butiran petani, plot dan musim adalah rekaan.",
  notFoundTitle: "Halaman tidak dijumpai",
  notFoundText: "Demo ini hanya ada satu halaman: kad skor My Paddy Field.",
  notFoundLink: "Pergi ke kad skor",
  errorTitle: "Berlaku ralat",
  errorText: "Kad skor tidak dapat dimuatkan. Pilihan anda tidak disimpan di mana-mana.",
  tryAgain: "Cuba lagi",
  guidanceLabel: "Panduan (tiada markah)",
  printButton: "Cetak ringkasan",
  printHint: "Untuk menyimpan PDF, pilih \"Simpan sebagai PDF\" dalam tetingkap cetak.",
  printUnavailable: "Pencetakan tidak tersedia dalam pelayar ini. Buka halaman ini dalam Chrome, Edge atau Safari untuk mencetak atau menyimpan PDF.",
  printTitle: "Ringkasan kad skor",
  printCategory: "Kategori",
  printTicked: "Aktiviti yang ditandakan",
  printSubtotal: "Subjumlah",
  printNoneTicked: "Tiada yang ditandakan",
  printTotal: "Jumlah",
  printedBy: "Dicetak oleh",
  printedOn: "pada",
  printFoot: "Data contoh rekaan. Tiada apa-apa pada halaman ini disimpan atau dihantar.",
  heroSub: "Tandakan setiap amalan yang selesai musim ini dan lihat sawah membesar.",
  breakdownTitle: "Pecahan skor",
  breakdownLead: "Setiap blok ialah satu kategori, mengikut saiz wajarannya. Ia terisi apabila mata diperoleh.",
  pathLabel: "Uji, Kitar Semula, Ganjaran",
  pathTest: "Uji:",
  pathTestText: "ujian tanah dan pH memandu kadar baja.",
  pathRecycle: "Kitar semula:",
  pathRecycleText: "jerami diuraikan, tidak dibakar.",
  pathReward: "Ganjaran:",
  pathRewardText: "amalan ditunjukkan sebagai skor yang jelas daripada {max}.",
};

export const dictionary: Record<Lang, Record<Key, string>> = { en, ms };

/** Dictionary key for each rating band's label. */
export const bandLabelKey: Record<BandId, Key> = {
  strong: "bandStrong",
  good: "bandGood",
  developing: "bandDeveloping",
  starting: "bandStarting",
};

/**
 * Fills {placeholders} in a dictionary string, e.g. fill("{min} to {max}",
 * { min: 0, max: 39 }). Throws if a placeholder has no value, so a missing
 * number shows up in tests rather than as "{max}" on screen. A typo in a
 * placeholder would also stop the page rendering, which the tests catch first.
 */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, name: string) => {
    if (!Object.hasOwn(values, name)) throw new Error(`No value for {${name}} in "${template}"`);
    return String(values[name]);
  });
}
