/**
 * Season records (ARCHITECTURE.md section 14): every form, field, limit and
 * option on the Field, Fertiliser, Water, Straw & carbon and Income tabs, and
 * the extra records on the Soil test, Plant health and Crop & yield tabs.
 * One generic form, table and store (records.ts, recordStore.ts) read this file.
 *
 * Bahasa Melayu wording is a draft for an IADA officer to check.
 * Never add a field for a person's name, IC number or phone.
 */
import type { Bilingual } from "@/i18n/dictionary";
import { fertilisers } from "./soil";

export type Tab = "field" | "soil" | "fertiliser" | "water" | "photos" | "crop" | "straw" | "income";

export type Option = { id: string; label: Bilingual };

export type RecordField = {
  id: string;
  label: Bilingual;
  type: "date" | "number" | "select" | "text";
  required?: boolean;
  min?: number;
  max?: number;
  step?: number;
  options?: Option[];
  hint?: Bilingual;
  /** Asked, and then required, only when another field has this answer. */
  when?: { field: string; is: string };
};

export type KindId =
  | "field_history" | "field_prep" | "planting" | "rice_check"
  | "soil_extra" | "amendment"
  | "fertiliser" | "leaf_colour" | "n_check"
  | "water_level" | "water_season" | "water_quality"
  | "scouting" | "pesticide"
  | "harvest" | "straw" | "income";

export type RecordKind = {
  id: KindId;
  tab: Tab;
  /** One per season (saving again replaces it), or a log with many entries. */
  mode: "single" | "log";
  title: Bilingual;
  intro: Bilingual;
  fields: RecordField[];
};

const b = (en: string, ms: string): Bilingual => ({ en, ms });
const o = (id: string, en: string, ms: string): Option => ({ id, label: b(en, ms) });
const yesNo = [o("yes", "Yes", "Ya"), o("no", "No", "Tidak")];

const date = (en = "Date", ms = "Tarikh"): RecordField => ({ id: "date", label: b(en, ms), type: "date", required: true });
const num = (id: string, label: Bilingual, min: number, max: number, step: number, more: Partial<RecordField> = {}): RecordField =>
  ({ id, label, type: "number", min, max, step, ...more });
const select = (id: string, label: Bilingual, options: Option[], more: Partial<RecordField> = {}): RecordField =>
  ({ id, label, type: "select", options, ...more });
const text = (id: string, label: Bilingual, more: Partial<RecordField> = {}): RecordField => ({ id, label, type: "text", ...more });
const must = { required: true };
const otherProduct = { field: "product", is: "other" };

/** The ten checks in DOA's Rice Check Padi 2022. */
export const riceChecks: Option[] = [
  o("c1", "Soil suitability", "Kesesuaian tanah"),
  o("c2", "Field condition", "Keadaan petak sawah"),
  o("c3", "Land preparation", "Penyediaan tanah"),
  o("c4", "Planting", "Penanaman"),
  o("c5", "Fertiliser management", "Pengurusan pembajaan"),
  o("c6", "Water management", "Pengurusan air"),
  o("c7", "Integrated pest management", "Pengurusan perosak bersepadu"),
  o("c8", "Harvest management", "Pengurusan penuaian"),
  o("c9", "Post-harvest handling", "Pengendalian lepas tuai"),
  o("c10", "Environment", "Alam sekitar"),
];

/** Straw methods that count as recycling: everything except burning. */
export const RECYCLED_STRAW = ["incorporated", "surface", "composted", "baled", "feed_mushroom"];

const perPlot = b("For the whole plot. Type 0 if none.", "Bagi seluruh plot. Taip 0 jika tiada.");
const cost = (id: string, en: string, ms: string) => num(id, b(en, ms), 0, 100000, 0.01, { ...must, hint: perPlot });

export const recordKinds: RecordKind[] = [
  // ---- Field
  {
    id: "field_history", tab: "field", mode: "single",
    title: b("Field history", "Sejarah sawah"),
    intro: b("What IRRI's Rice Crop Manager asks before it gives advice for one field.", "Perkara yang ditanya oleh Rice Crop Manager IRRI sebelum memberi nasihat bagi sesuatu sawah."),
    fields: [
      select("soilType", b("Soil type", "Jenis tanah"), [
        o("clay", "Clay", "Liat"), o("loam", "Loam", "Lom"), o("sandy", "Sandy", "Berpasir"),
        o("acid_sulfate", "Acid sulfate", "Asid sulfat"), o("peat", "Peat", "Gambut"), o("unknown", "Not known", "Tidak diketahui"),
      ], must),
      select("previousCrop", b("Previous crop", "Tanaman sebelum ini"), [
        o("paddy", "Paddy", "Padi"), o("other", "Another crop", "Tanaman lain"), o("fallow", "Left fallow", "Dibiarkan rehat"),
      ], must),
      num("usualYield", b("Usual yield, t/ha", "Hasil biasa, t/ha"), 0, 15, 0.1, must),
      select("lastStraw", b("Straw last season", "Jerami musim lepas"), [
        o("kept", "Kept in the field", "Dikekalkan di sawah"), o("removed", "Taken away", "Dibawa keluar"), o("burned", "Burned", "Dibakar"),
      ], must),
      select("stress", b("Flood or drought in the last 3 years", "Banjir atau kemarau dalam 3 tahun lepas"), [
        o("none", "Neither", "Tiada"), o("flood", "Flood", "Banjir"), o("drought", "Drought", "Kemarau"), o("both", "Both", "Kedua-duanya"),
      ], must),
      select("waterControl", b("Who controls irrigation", "Siapa mengawal pengairan"), [
        o("farmer", "Farmer", "Petani"), o("scheme", "Irrigation scheme", "Skim pengairan"), o("rain", "Rain only", "Hujan sahaja"),
      ], must),
    ],
  },
  {
    id: "field_prep", tab: "field", mode: "single",
    title: b("Field and land preparation", "Petak dan penyediaan tanah"),
    intro: b("DOA: level the plot, keep the bunds sound and do not burn in a normal season.", "DOA: ratakan petak, jaga batas dan jangan bakar pada musim biasa."),
    fields: [
      date("First tillage date", "Tarikh pembajakan pertama"),
      { id: "lastTillage", label: b("Last tillage date", "Tarikh pembajakan terakhir"), type: "date" },
      select("level", b("Is the plot level, within about 5 cm?", "Adakah petak rata, dalam lingkungan 5 cm?"), yesNo, must),
      select("bunds", b("Are the bunds sound?", "Adakah batas dalam keadaan baik?"), yesNo, must),
      select("inletOutlet", b("Does it have its own water inlet and outlet?", "Adakah saluran masuk dan keluar air sendiri?"), yesNo, must),
      select("weedyRice", b("Weedy rice last season", "Padi angin musim lepas"), [
        o("none", "None", "Tiada"), o("some", "Some", "Sedikit"), o("many", "A lot", "Banyak"),
      ], must),
    ],
  },
  {
    id: "planting", tab: "field", mode: "single",
    title: b("Seed and planting", "Benih dan penanaman"),
    intro: b("DOA: 120 to 140 kg/ha for direct seeding, 80 kg/ha for machine transplanting. About 460 panicles per m² is the target for 10 t/ha.", "DOA: 120 hingga 140 kg/ha bagi tabur terus, 80 kg/ha bagi mesin cedung. Kira-kira 460 tangkai setiap m² ialah sasaran bagi 10 t/ha."),
    fields: [
      date("Sowing or transplanting date in the field", "Tarikh menabur atau mencedung di sawah"),
      select("method", b("Planting method", "Kaedah penanaman"), [
        o("direct", "Direct seeding", "Tabur terus"), o("transplant_machine", "Machine transplanting", "Cedung mesin"), o("transplant_hand", "Hand transplanting", "Cedung tangan"),
      ], must),
      select("certified", b("Certified seed?", "Benih sah?"), yesNo, must),
      num("seedRate", b("Seed rate, kg/ha", "Kadar benih, kg/ha"), 1, 300, 1, must),
      num("plants", b("Plants per m²", "Bilangan pokok setiap m²"), 0, 2000, 1, { hint: b("DOA target: about 500 at 35 days.", "Sasaran DOA: kira-kira 500 pada 35 hari.") }),
      num("panicles", b("Panicles per m²", "Bilangan tangkai setiap m²"), 0, 2000, 1),
    ],
  },
  {
    id: "rice_check", tab: "field", mode: "single",
    title: b("Malaysian Rice Check: ten checks", "Rice Check Malaysia: sepuluh semakan"),
    intro: b("Answer yes or no for each check in DOA's Rice Check Padi 2022. Each \"no\" needs a corrective action.", "Jawab ya atau tidak bagi setiap semakan dalam Rice Check Padi 2022 DOA. Setiap \"tidak\" memerlukan tindakan pembetulan."),
    fields: riceChecks.flatMap((c, i) => [
      select(c.id, b(`${i + 1}. ${c.label.en}`, `${i + 1}. ${c.label.ms}`), yesNo, must),
      text(`${c.id}_action`, b(`Corrective action for check ${i + 1}`, `Tindakan pembetulan bagi semakan ${i + 1}`), { when: { field: c.id, is: "no" } }),
    ]),
  },
  // ---- Soil
  {
    id: "soil_extra", tab: "soil", mode: "log",
    title: b("Fuller soil record", "Rekod tanah lanjutan"),
    intro: b("Extra results from the same laboratory report. Cation exchange capacity (CEC) sets how much organic matter to add.", "Keputusan tambahan daripada laporan makmal yang sama. Kapasiti pertukaran kation (KPK) menentukan jumlah bahan organik."),
    fields: [
      date("Date of the extra results", "Tarikh keputusan tambahan"),
      num("cec", b("CEC, cmol/kg", "KPK, cmol/kg"), 0, 100, 0.1, must),
      num("organicC", b("Organic carbon, %", "Karbon organik, %"), 0, 60, 0.01),
      num("totalN", b("Total nitrogen, %", "Jumlah nitrogen, %"), 0, 5, 0.01),
      num("ec", b("Salinity (EC), dS/m", "Kemasinan (EC), dS/m"), 0, 50, 0.1),
    ],
  },
  {
    id: "amendment", tab: "soil", mode: "log",
    title: b("Lime and organic matter applied", "Kapur dan bahan organik yang digunakan"),
    intro: b("What was actually put on the field. Compost and manure also count in the carbon estimate.", "Apa yang sebenarnya ditabur di sawah. Kompos dan baja haiwan turut dikira dalam anggaran karbon."),
    fields: [
      date(),
      select("material", b("Material", "Bahan"), [
        o("gml", "Lime (GML)", "Kapur (GML)"), o("compost", "Compost", "Kompos"), o("manure", "Animal manure", "Baja haiwan"), o("green_manure", "Green manure", "Baja hijau"),
      ], must),
      num("tPerHa", b("Amount, t/ha", "Jumlah, t/ha"), 0.1, 50, 0.1, must),
    ],
  },
  // ---- Fertiliser
  {
    id: "fertiliser", tab: "fertiliser", mode: "log",
    title: b("Fertiliser used", "Baja yang digunakan"),
    intro: b("Add one entry for each product, each time it is applied.", "Tambah satu rekod bagi setiap produk, setiap kali ditabur."),
    fields: [
      date(),
      select("product", b("Product", "Produk"), [
        ...Object.entries(fertilisers).map(([id, f]) => o(id, f.name, f.name)),
        o("other", "Another product", "Produk lain"),
      ], must),
      num("kg", b("Total applied, kg", "Jumlah ditabur, kg"), 0.1, 5000, 0.1, { ...must, hint: b("One bag of subsidy fertiliser is usually 20, 25 or 50 kg: check the label.", "Satu beg baja subsidi biasanya 20, 25 atau 50 kg: semak label.") }),
      num("areaHa", b("Area covered, ha", "Keluasan ditabur, ha"), 0.01, 100, 0.01, must),
      num("nPct", b("Nitrogen (N), %", "Nitrogen (N), %"), 0, 50, 0.1, { when: otherProduct, hint: b("Type the grade on the bag.", "Taip gred pada beg.") }),
      num("pPct", b("Phosphate (P₂O₅), %", "Fosfat (P₂O₅), %"), 0, 60, 0.1, { when: otherProduct }),
      num("kPct", b("Potash (K₂O), %", "Potasy (K₂O), %"), 0, 65, 0.1, { when: otherProduct }),
    ],
  },
  {
    id: "leaf_colour", tab: "fertiliser", mode: "log",
    title: b("Leaf colour chart", "Carta warna daun"),
    intro: b("Compare 10 young, fully open leaves with the chart. IRRI: apply nitrogen when 6 or more are paler than the critical colour.", "Bandingkan 10 daun muda yang terbuka penuh dengan carta. IRRI: tabur nitrogen apabila 6 atau lebih daun lebih pucat daripada warna kritikal."),
    fields: [
      date(),
      num("pale", b("Leaves paler than the critical colour, out of 10", "Daun lebih pucat daripada warna kritikal, daripada 10"), 0, 10, 1, { ...must, hint: b("Critical colour: 3 for direct seeding, 3.5 for transplanting. Calibrate it locally.", "Warna kritikal: 3 bagi tabur terus, 3.5 bagi cedung. Perlu ditentukur setempat.") }),
      num("average", b("Average chart reading", "Purata bacaan carta"), 1, 6, 0.1),
      select("applied", b("Nitrogen applied?", "Nitrogen ditabur?"), yesNo, must),
    ],
  },
  {
    id: "n_check", tab: "fertiliser", mode: "single",
    title: b("Nitrogen check plot", "Plot semakan nitrogen"),
    intro: b("A small part of the field that gets P and K but no nitrogen. It shows how much grain the urea really adds.", "Sebahagian kecil sawah yang diberi P dan K tetapi tanpa nitrogen. Ia menunjukkan hasil tambahan sebenar daripada urea."),
    fields: [
      num("areaM2", b("Check plot area, m²", "Keluasan plot semakan, m²"), 1, 1000, 1, { ...must, hint: b("About 5 m by 5 m, with its own small bund.", "Kira-kira 5 m kali 5 m, dengan batas kecil sendiri.") }),
      num("yieldTHa", b("Check plot yield, t/ha", "Hasil plot semakan, t/ha"), 0, 15, 0.01, must),
    ],
  },
  // ---- Water
  {
    id: "water_level", tab: "water", mode: "log",
    title: b("Water level and field water tube", "Paras air dan tiub air sawah"),
    intro: b("Measure from the soil surface. Use a minus sign when the water in the tube is below the surface.", "Ukur dari permukaan tanah. Guna tanda tolak apabila air dalam tiub berada di bawah permukaan."),
    fields: [
      date(),
      num("depthCm", b("Water depth, cm", "Kedalaman air, cm"), -60, 60, 0.5, { ...must, hint: b("5 means 5 cm above the soil. -15 means 15 cm below it.", "5 bermaksud 5 cm di atas tanah. -15 bermaksud 15 cm di bawahnya.") }),
      select("event", b("What happened", "Kejadian"), [
        o("reading", "Reading only", "Bacaan sahaja"), o("irrigated", "Irrigated", "Diairi"), o("drained", "Drained", "Disalirkan"), o("final_drain", "Final drain before harvest", "Saliran akhir sebelum tuai"),
      ], must),
    ],
  },
  {
    id: "water_season", tab: "water", mode: "single",
    title: b("Water used this season", "Air yang digunakan musim ini"),
    intro: b("Totals for the season. An estimate is fine: number of irrigations times the depth added each time.", "Jumlah bagi musim ini. Anggaran memadai: bilangan pengairan darab kedalaman air setiap kali."),
    fields: [
      num("irrigations", b("Number of irrigations", "Bilangan pengairan"), 0, 200, 1, must),
      num("irrigationMm", b("Irrigation water, mm", "Air pengairan, mm"), 0, 5000, 1, must),
      num("rainMm", b("Rainfall, mm", "Hujan, mm"), 0, 5000, 1, must),
      select("preSeason", b("Field before planting", "Keadaan sawah sebelum penanaman"), [
        o("short", "Dry for less than 180 days", "Kering kurang 180 hari"), o("long", "Dry for more than 180 days", "Kering lebih 180 hari"), o("flooded", "Flooded for more than 30 days", "Bertakung air lebih 30 hari"),
      ], must),
    ],
  },
  {
    id: "water_quality", tab: "water", mode: "log",
    title: b("Water quality", "Kualiti air"),
    intro: b("Compared with Malaysia's Class IV limits for irrigation water, and a stricter salt limit for paddy.", "Dibandingkan dengan had Kelas IV Malaysia bagi air pengairan, dan had garam yang lebih ketat bagi padi."),
    fields: [
      date(),
      select("point", b("Sampling point", "Titik sampel"), [
        o("inlet", "Inlet", "Saluran masuk"), o("field", "In the field", "Dalam sawah"), o("outlet", "Outlet", "Saluran keluar"),
      ], must),
      num("ph", b("Water pH", "pH air"), 0, 14, 0.1, must),
      num("ec", b("Electrical conductivity, dS/m", "Kekonduksian elektrik, dS/m"), 0, 60, 0.01, { ...must, hint: b("1,000 µS/cm is 1 dS/m.", "1,000 µS/cm bersamaan 1 dS/m.") }),
      num("ammoniacalN", b("Ammoniacal nitrogen, mg/l", "Nitrogen ammonia, mg/l"), 0, 100, 0.01, { hint: b("Only if a test kit is available.", "Hanya jika kit ujian tersedia.") }),
      select("look", b("Colour and smell", "Warna dan bau"), [
        o("clear", "Clear, no smell", "Jernih, tiada bau"), o("muddy", "Muddy", "Keruh"), o("green", "Green", "Hijau"), o("smelly", "Bad smell or oily", "Berbau atau berminyak"),
      ], must),
    ],
  },
  // ---- Plant health
  {
    id: "scouting", tab: "photos", mode: "log",
    title: b("Pest, disease and weed checks", "Pemeriksaan perosak, penyakit dan rumpai"),
    intro: b("Walk the field each week and record what you count. DOA example: act on rats at 5% damage.", "Periksa sawah setiap minggu dan rekod kiraan anda. Contoh DOA: bertindak terhadap tikus pada kerosakan 5%."),
    fields: [
      date(),
      select("pest", b("Problem", "Masalah"), [
        o("none", "None found", "Tiada ditemui"), o("rat", "Rats", "Tikus"), o("bph", "Brown planthopper", "Bena perang"), o("stem_borer", "Stem borer", "Ulat pengorek batang"),
        o("leaf_folder", "Leaf folder", "Ulat gulung daun"), o("snail", "Golden apple snail", "Siput gondang emas"), o("blast", "Blast", "Karah"),
        o("sheath_blight", "Sheath blight", "Hawar seludang"), o("blb", "Bacterial leaf blight", "Hawar daun bakteria"), o("weedy_rice", "Weedy rice", "Padi angin"), o("weeds", "Other weeds", "Rumpai lain"), o("other", "Other", "Lain-lain"),
      ], must),
      num("damagePct", b("Plants damaged, %", "Pokok rosak, %"), 0, 100, 1, must),
      num("count", b("Count per m² (if counted)", "Kiraan setiap m² (jika dikira)"), 0, 10000, 1),
      select("action", b("Action taken", "Tindakan diambil"), [
        o("watch", "Keep watching", "Terus pantau"), o("cultural", "Field method, such as hand removal or water", "Kaedah kultur, seperti buang dengan tangan atau air"),
        o("biological", "Biological control", "Kawalan biologi"), o("chemical", "Pesticide, above the threshold", "Racun, melebihi paras ambang"),
      ], must),
    ],
  },
  {
    id: "pesticide", tab: "photos", mode: "log",
    title: b("Pesticide use", "Penggunaan racun perosak"),
    intro: b("DOA: use registered products only, hold the field water for 24 hours after spraying and triple-rinse empty containers.", "DOA: guna produk berdaftar sahaja, tahan air sawah selama 24 jam selepas menyembur dan bilas bekas kosong tiga kali."),
    fields: [
      date(),
      text("product", b("Product name on the label", "Nama produk pada label"), must),
      text("regNo", b("Registration number (LRMP)", "Nombor pendaftaran (LRMP)"), must),
      text("reason", b("Reason", "Sebab"), must),
      text("dose", b("Dose used, with unit", "Dos digunakan, dengan unit"), must),
      select("operator", b("Applied by", "Disembur oleh"), [
        o("farmer", "Farmer", "Petani"), o("contractor", "Contractor", "Kontraktor"), o("drone", "Drone operator", "Pengendali dron"),
      ], must),
      select("held", b("Water held for 24 hours?", "Air ditahan 24 jam?"), yesNo, must),
      select("disposal", b("Empty containers", "Bekas kosong"), [
        o("collected", "Triple-rinsed and sent for collection", "Dibilas tiga kali dan dihantar ke pusat kutipan"), o("stored", "Stored safely", "Disimpan dengan selamat"), o("other", "Other", "Lain-lain"),
      ], must),
    ],
  },
  // ---- Crop and yield
  {
    id: "harvest", tab: "crop", mode: "single",
    title: b("Harvest and mill delivery", "Penuaian dan penghantaran ke kilang"),
    intro: b("DOA: harvest at 85 to 90% yellow grain and deliver within 24 hours. IRRI: 20 to 25% grain moisture at harvest.", "DOA: tuai apabila 85 hingga 90% biji berwarna kuning dan hantar dalam 24 jam. IRRI: kelembapan biji 20 hingga 25% semasa tuai."),
    fields: [
      date("Harvest date", "Tarikh tuai"),
      num("ripePct", b("Yellow grain, %", "Biji kuning, %"), 0, 100, 1, must),
      num("moisture", b("Grain moisture, %", "Kelembapan biji, %"), 5, 45, 0.1, must),
      num("hours", b("Hours from harvest to mill", "Jam dari tuai ke kilang"), 0, 240, 1, must),
      num("deductionPct", b("Mill deduction, %", "Potongan kilang, %"), 0, 60, 0.1, must),
      num("lossPct", b("Estimated field loss, %", "Anggaran kehilangan di sawah, %"), 0, 60, 0.1),
    ],
  },
  // ---- Straw
  {
    id: "straw", tab: "straw", mode: "single",
    title: b("Straw management", "Pengurusan jerami"),
    intro: b("What was done with the straw left from the last harvest, before this season's planting.", "Apa yang dilakukan dengan jerami daripada tuaian lepas, sebelum penanaman musim ini."),
    fields: [
      date(),
      select("method", b("Method", "Kaedah"), [
        o("incorporated", "Worked into the soil", "Dibajak ke dalam tanah"), o("surface", "Left on the surface to break down", "Dibiarkan mereput di permukaan"), o("composted", "Composted", "Dijadikan kompos"),
        o("baled", "Baled and taken away", "Dibal dan dibawa keluar"), o("feed_mushroom", "Animal feed or mushrooms", "Makanan ternakan atau cendawan"), o("burned", "Burned", "Dibakar"),
      ], must),
      num("tonnes", b("Dry straw, tonnes for the whole plot", "Jerami kering, tan bagi seluruh plot"), 0.1, 1000, 0.1, { ...must, hint: b("If not weighed, use about 0.75 t of straw for each tonne of grain.", "Jika tidak ditimbang, guna kira-kira 0.75 t jerami bagi setiap tan padi.") }),
      select("decomposer", b("Decomposer used?", "Pengurai digunakan?"), yesNo, must),
    ],
  },
  // ---- Income
  {
    id: "income", tab: "income", mode: "single",
    title: b("Income and costs this season", "Pendapatan dan kos musim ini"),
    intro: b("Use amounts in ringgit for the whole plot.", "Guna jumlah dalam ringgit bagi seluruh plot."),
    fields: [
      num("tonnesSold", b("Paddy delivered, tonnes", "Padi dihantar, tan"), 0, 1000, 0.01, { ...must, hint: b("Weight before the mill deduction.", "Berat sebelum potongan kilang.") }),
      num("price", b("Price, RM per tonne", "Harga, RM setiap tan"), 0, 10000, 1, must),
      num("deductionPct", b("Mill deduction, %", "Potongan kilang, %"), 0, 60, 0.1, must),
      cost("subsidies", "Subsidies and incentives received, RM", "Subsidi dan insentif diterima, RM"),
      cost("seed", "Seed, RM", "Benih, RM"),
      cost("fertiliserCost", "Fertiliser and lime, RM", "Baja dan kapur, RM"),
      cost("pesticideCost", "Pesticide, RM", "Racun, RM"),
      cost("machinery", "Machinery, RM", "Jentera, RM"),
      cost("labour", "Labour, RM", "Upah pekerja, RM"),
      cost("waterCost", "Water and pumping, RM", "Air dan pengepaman, RM"),
      cost("rent", "Land rent, RM", "Sewa tanah, RM"),
    ],
  },
];

export const COST_FIELDS = ["seed", "fertiliserCost", "pesticideCost", "machinery", "labour", "waterCost", "rent"] as const;

export const kindsFor = (tab: Tab) => recordKinds.filter((k) => k.tab === tab);

/** Longest text a record field keeps. */
export const TEXT_MAX = 160;
