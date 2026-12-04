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
};

export const dictionary: Record<Lang, Record<Key, string>> = { en, ms };

/** Dictionary key for each rating band's label. */
export const bandLabelKey: Record<BandId, Key> = {
  strong: "bandStrong",
  good: "bandGood",
  developing: "bandDeveloping",
  starting: "bandStarting",
};
