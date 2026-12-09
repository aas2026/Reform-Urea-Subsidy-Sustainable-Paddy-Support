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
  // navigation
  mainNav: "Main",
  navScoreCard: "Score card",
  navCrop: "Crop & yield",
  // crop record and yield (ARCHITECTURE.md section 13)
  cropTitle: "Crop record and yield",
  cropIntro:
    "Record each season's sowing date, variety and expected harvest date, then the yield once harvested. The app compares the two latest harvested seasons.",
  cropMemoryNotice:
    "Demo mode: no database is connected, so records are kept only until the server restarts.",
  cropLoadError: "Crop records could not load. Try again later.",
  cropFormTitle: "Add or update a season",
  cropSeasonType: "Season",
  cropYear: "Year",
  cropSowingDate: "Sowing date",
  cropVariety: "Variety",
  cropOtherVariety: "Other",
  cropChoose: "Choose…",
  cropExpectedHarvest: "Expected harvest date",
  cropExpectedHint: "Worked out from the sowing date and variety ({days} days). Change it if you know the date.",
  cropDaysDraft: "Days to harvest are draft values, to be checked against MARDI variety sheets.",
  cropYield: "Yield (t/ha)",
  cropYieldHint: "Leave blank if not harvested yet.",
  cropSameSeasonNote: "Saving the same season and year again replaces it.",
  cropSave: "Save season",
  cropSaving: "Saving…",
  cropSaved: "Season saved.",
  cropSaveFailed: "The season could not be saved. Try again.",
  cropErrorsTitle: "Check these fields:",
  cropErrHarvestBeforeSowing: "The expected harvest date must be after the sowing date.",
  cropErrYield: "Yield must be between {min} and {max} t/ha.",
  cropTableTitle: "Seasons",
  cropNone: "No seasons recorded yet.",
  cropNotHarvested: "Not harvested",
  cropActions: "Actions",
  cropRemove: "Remove",
  cropRemoveLabel: "Remove {season}",
  yieldTitle: "Yield: latest season against the one before",
  yieldUp: "Yield went up",
  yieldDown: "Yield went down",
  yieldSame: "Yield stayed the same",
  yieldDetail:
    "{current} t/ha in {currentSeason}, against {previous} t/ha in {previousSeason}: {diff} t/ha ({percent}).",
  yieldNeedTwo: "Record the yield for at least two seasons to see whether it went up or down.",
  yieldNote: "Compares recorded yields only. Weather, pests and the area harvested also affect yield.",
  cropFoot: "Fictional sample plot. Do not enter real farmer details.",
  navSoil: "Soil test",
  soilTitle: "Soil test and fertiliser advice",
  soilIntro:
    "Enter the results from the soil test report. The app works out a fertiliser rate and whether the field needs liming.",
  soilDraftNotice:
    "Draft rates: every fertiliser and lime rate on this page is a placeholder until it is checked against MARDI/DOA tables. Do not use it in the field.",
  soilFormTitle: "Add a soil test result",
  soilSampleDate: "Sample date",
  soilLab: "Laboratory (optional)",
  soilPh: "Soil pH",
  soilOm: "Organic matter, % (optional)",
  soilP: "Available P, mg/kg",
  soilK: "Exchangeable K, cmol/kg",
  soilUploadNote:
    "Uploading the lab report and reading it automatically comes in the next phase. For now, type the numbers from the report.",
  soilSave: "Save and calculate",
  soilSaved: "Soil test saved.",
  soilSaveFailed: "The soil test could not be saved. Try again.",
  soilAdviceTitle: "Advice from the latest test ({date})",
  soilNoTests: "No soil tests yet. Add one to see the advice.",
  soilPhLow: "pH {ph} is below the target of {min} to {max}.",
  soilPhTarget: "pH {ph} is within the target of {min} to {max}.",
  soilPhHigh: "pH {ph} is above the target of {min} to {max}.",
  soilLimeYes:
    "Liming (pengapuran) recommended: {t} t/ha of ground magnesium limestone (GML), about {bags} bags of 50 kg per relong, during land preparation.",
  soilLimeNo: "No liming needed.",
  soilNeedTitle: "Nutrient need, kg/ha per season",
  soilNutrient: "Nutrient",
  soilSoilLevel: "Soil level",
  soilClassLow: "low",
  soilClassMedium: "medium",
  soilClassHigh: "high",
  soilProductsTitle: "Fertiliser to apply per season",
  soilProduct: "Fertiliser",
  soilKgHa: "kg/ha",
  soilBagsHa: "Bags (50 kg) per ha",
  soilKgRelong: "kg per relong",
  soilSplitNote: "Split the applications by growth stage as in the MARDI schedule (not built in yet).",
  soilHistoryTitle: "Soil tests",
  soilRemoveLabel: "Remove soil test of {date}",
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
  mainNav: "Utama",
  navScoreCard: "Kad skor",
  navCrop: "Tanaman & hasil",
  cropTitle: "Rekod tanaman dan hasil",
  cropIntro:
    "Rekodkan tarikh menabur, varieti dan jangkaan tarikh tuai bagi setiap musim, kemudian hasil selepas dituai. Aplikasi membandingkan dua musim terakhir yang sudah dituai.",
  cropMemoryNotice:
    "Mod demo: tiada pangkalan data disambungkan, jadi rekod disimpan hanya sehingga pelayan dimulakan semula.",
  cropLoadError: "Rekod tanaman tidak dapat dimuatkan. Cuba lagi nanti.",
  cropFormTitle: "Tambah atau kemas kini musim",
  cropSeasonType: "Musim",
  cropYear: "Tahun",
  cropSowingDate: "Tarikh menabur",
  cropVariety: "Varieti",
  cropOtherVariety: "Lain-lain",
  cropChoose: "Pilih…",
  cropExpectedHarvest: "Jangkaan tarikh tuai",
  cropExpectedHint: "Dikira daripada tarikh menabur dan varieti ({days} hari). Ubah jika anda tahu tarikhnya.",
  cropDaysDraft: "Bilangan hari hingga tuai ialah nilai draf, perlu disemak dengan risalah varieti MARDI.",
  cropYield: "Hasil (t/ha)",
  cropYieldHint: "Biarkan kosong jika belum dituai.",
  cropSameSeasonNote: "Menyimpan musim dan tahun yang sama sekali lagi akan menggantikannya.",
  cropSave: "Simpan musim",
  cropSaving: "Menyimpan…",
  cropSaved: "Musim disimpan.",
  cropSaveFailed: "Musim tidak dapat disimpan. Cuba lagi.",
  cropErrorsTitle: "Semak ruangan ini:",
  cropErrHarvestBeforeSowing: "Jangkaan tarikh tuai mesti selepas tarikh menabur.",
  cropErrYield: "Hasil mesti antara {min} dan {max} t/ha.",
  cropTableTitle: "Musim",
  cropNone: "Belum ada musim direkodkan.",
  cropNotHarvested: "Belum dituai",
  cropActions: "Tindakan",
  cropRemove: "Buang",
  cropRemoveLabel: "Buang {season}",
  yieldTitle: "Hasil: musim terkini berbanding musim sebelumnya",
  yieldUp: "Hasil naik",
  yieldDown: "Hasil turun",
  yieldSame: "Hasil tidak berubah",
  yieldDetail:
    "{current} t/ha pada {currentSeason}, berbanding {previous} t/ha pada {previousSeason}: {diff} t/ha ({percent}).",
  yieldNeedTwo: "Rekodkan hasil sekurang-kurangnya dua musim untuk melihat sama ada hasil naik atau turun.",
  yieldNote: "Membandingkan hasil yang direkodkan sahaja. Cuaca, perosak dan keluasan yang dituai juga mempengaruhi hasil.",
  cropFoot: "Plot contoh rekaan. Jangan masukkan butiran petani sebenar.",
  navSoil: "Ujian tanah",
  soilTitle: "Ujian tanah dan cadangan baja",
  soilIntro:
    "Masukkan keputusan daripada laporan ujian tanah. Aplikasi mengira kadar baja dan sama ada sawah perlu pengapuran.",
  soilDraftNotice:
    "Kadar draf: semua kadar baja dan kapur di halaman ini ialah nilai sementara sehingga disemak dengan jadual MARDI/DOA. Jangan gunakan di lapangan.",
  soilFormTitle: "Tambah keputusan ujian tanah",
  soilSampleDate: "Tarikh sampel",
  soilLab: "Makmal (pilihan)",
  soilPh: "pH tanah",
  soilOm: "Bahan organik, % (pilihan)",
  soilP: "P tersedia, mg/kg",
  soilK: "K boleh tukar ganti, cmol/kg",
  soilUploadNote:
    "Muat naik laporan makmal dan bacaan automatik akan datang dalam fasa seterusnya. Buat masa ini, taip nombor daripada laporan.",
  soilSave: "Simpan dan kira",
  soilSaved: "Ujian tanah disimpan.",
  soilSaveFailed: "Ujian tanah tidak dapat disimpan. Cuba lagi.",
  soilAdviceTitle: "Cadangan daripada ujian terkini ({date})",
  soilNoTests: "Belum ada ujian tanah. Tambah satu untuk melihat cadangan.",
  soilPhLow: "pH {ph} di bawah sasaran {min} hingga {max}.",
  soilPhTarget: "pH {ph} dalam julat sasaran {min} hingga {max}.",
  soilPhHigh: "pH {ph} melebihi sasaran {min} hingga {max}.",
  soilLimeYes:
    "Pengapuran disyorkan: {t} t/ha kapur GML (ground magnesium limestone), kira-kira {bags} beg 50 kg setiap relong, semasa penyediaan tanah.",
  soilLimeNo: "Pengapuran tidak diperlukan.",
  soilNeedTitle: "Keperluan nutrien, kg/ha semusim",
  soilNutrient: "Nutrien",
  soilSoilLevel: "Tahap dalam tanah",
  soilClassLow: "rendah",
  soilClassMedium: "sederhana",
  soilClassHigh: "tinggi",
  soilProductsTitle: "Baja yang perlu ditabur semusim",
  soilProduct: "Baja",
  soilKgHa: "kg/ha",
  soilBagsHa: "Beg (50 kg) sehektar",
  soilKgRelong: "kg setiap relong",
  soilSplitNote: "Bahagikan pembajaan mengikut peringkat pertumbuhan seperti jadual MARDI (belum dimasukkan).",
  soilHistoryTitle: "Ujian tanah",
  soilRemoveLabel: "Buang ujian tanah {date}",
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
