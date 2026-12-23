/**
 * trade-data.js — Pure ES module (zero DOM) shared by TradeLane Desk and its Action Bridge.
 *
 * Reference 2026 cross-border tariff schedules, freight lane baselines, FTA preferences,
 * compliance rules, and deterministic landed-cost waterfall calculator.
 */

export const TRADE_CORRIDORS = [
  {
    id: "VN-US",
    label: "Vietnam -> United States",
    origin: "VN",
    destination: "US",
    originPort: "Hai Phong / Cat Lai (VNSGN)",
    destPort: "Los Angeles / Long Beach (USLAX)",
    ftaName: null,
    ftaDiscountPct: 0,
    extraTariffRate: 0.10,
    extraTariffLabel: "US Reciprocal Baseline Tariff (10%)",
    vatRate: 0,
    vatLabel: "US Federal Import VAT (0%; state sales tax at retail)",
    mpfRate: 0.003464,
    mpfMinUsd: 32.71,
    mpfMaxUsd: 634.62,
    hmfOceanRate: 0.00125,
    brokerageUsd: 165,
    oceanLclPerKg: 0.42,
    oceanFclPerKg: 0.24,
    airPerKg: 4.85,
    transitOceanDays: "22-28 days",
    transitAirDays: "4-6 days",
    deMinimisNote: "Section 321 de minimis ($800) requires formal entry for commercial bulk shipments.",
  },
  {
    id: "VN-EU",
    label: "Vietnam -> European Union (EVFTA)",
    origin: "VN",
    destination: "EU",
    originPort: "Cat Lai / Hai Phong (VNSGN)",
    destPort: "Rotterdam / Hamburg (NLRTM)",
    ftaName: "EVFTA (EUR.1 / REX Origin)",
    ftaDiscountPct: 1.0,
    extraTariffRate: 0,
    extraTariffLabel: "No punitive surcharge",
    vatRate: 0.20,
    vatLabel: "EU Import VAT (20% standard reference, recoverable if VAT-registered)",
    mpfRate: 0,
    mpfMinUsd: 0,
    mpfMaxUsd: 0,
    hmfOceanRate: 0,
    brokerageUsd: 145,
    oceanLclPerKg: 0.38,
    oceanFclPerKg: 0.21,
    airPerKg: 4.60,
    transitOceanDays: "28-35 days",
    transitAirDays: "3-5 days",
    deMinimisNote: "EVFTA eliminates MFN duty to 0% on qualifying Vietnam-origin goods with REX/EUR.1.",
  },
  {
    id: "VN-UK",
    label: "Vietnam -> United Kingdom (UKVFTA)",
    origin: "VN",
    destination: "UK",
    originPort: "Cat Lai (VNSGN)",
    destPort: "Felixstowe / London Gateway (GBFXT)",
    ftaName: "UKVFTA (Origin Declaration)",
    ftaDiscountPct: 1.0,
    extraTariffRate: 0,
    extraTariffLabel: "No punitive surcharge",
    vatRate: 0.20,
    vatLabel: "UK Import VAT (20%, Postponed VAT Accounting available)",
    mpfRate: 0,
    mpfMinUsd: 0,
    mpfMaxUsd: 0,
    hmfOceanRate: 0,
    brokerageUsd: 150,
    oceanLclPerKg: 0.40,
    oceanFclPerKg: 0.22,
    airPerKg: 4.75,
    transitOceanDays: "30-36 days",
    transitAirDays: "3-5 days",
    deMinimisNote: "UKVFTA mirrors EVFTA zero-duty access for qualifying origin declarations.",
  },
  {
    id: "CN-US",
    label: "China -> United States (Sec 301)",
    origin: "CN",
    destination: "US",
    originPort: "Shenzhen / Ningbo (CNNGB)",
    destPort: "Los Angeles / Long Beach (USLAX)",
    ftaName: null,
    ftaDiscountPct: 0,
    extraTariffRate: 0.25,
    extraTariffLabel: "US Section 301 + Reciprocal Surcharge (25% reference)",
    vatRate: 0,
    vatLabel: "US Federal Import VAT (0%)",
    mpfRate: 0.003464,
    mpfMinUsd: 32.71,
    mpfMaxUsd: 634.62,
    hmfOceanRate: 0.00125,
    brokerageUsd: 175,
    oceanLclPerKg: 0.36,
    oceanFclPerKg: 0.20,
    airPerKg: 4.50,
    transitOceanDays: "16-22 days",
    transitAirDays: "3-5 days",
    deMinimisNote: "China-origin goods face Section 301 duties; commercial entries require full HTS filing.",
  },
  {
    id: "CN-EU",
    label: "China -> European Union",
    origin: "CN",
    destination: "EU",
    originPort: "Shanghai / Shenzhen (CNSHA)",
    destPort: "Rotterdam (NLRTM)",
    ftaName: null,
    ftaDiscountPct: 0,
    extraTariffRate: 0,
    extraTariffLabel: "Standard MFN (no bilateral FTA)",
    vatRate: 0.20,
    vatLabel: "EU Import VAT (20% standard reference)",
    mpfRate: 0,
    mpfMinUsd: 0,
    mpfMaxUsd: 0,
    hmfOceanRate: 0,
    brokerageUsd: 145,
    oceanLclPerKg: 0.34,
    oceanFclPerKg: 0.19,
    airPerKg: 4.40,
    transitOceanDays: "30-38 days",
    transitAirDays: "3-5 days",
    deMinimisNote: "Full MFN tariff + 20% import VAT applies; EORI number required.",
  },
  {
    id: "IN-US",
    label: "India -> United States",
    origin: "IN",
    destination: "US",
    originPort: "Nhava Sheva / Mundra (INNSA)",
    destPort: "Newark / Savannah (USNYC)",
    ftaName: null,
    ftaDiscountPct: 0,
    extraTariffRate: 0.10,
    extraTariffLabel: "US Reciprocal Baseline Tariff (10%)",
    vatRate: 0,
    vatLabel: "US Federal Import VAT (0%)",
    mpfRate: 0.003464,
    mpfMinUsd: 32.71,
    mpfMaxUsd: 634.62,
    hmfOceanRate: 0.00125,
    brokerageUsd: 165,
    oceanLclPerKg: 0.44,
    oceanFclPerKg: 0.25,
    airPerKg: 5.10,
    transitOceanDays: "26-34 days",
    transitAirDays: "4-6 days",
    deMinimisNote: "MFN duty plus 10% reciprocal baseline; check textile/apparel quota rules.",
  },
  {
    id: "MX-US",
    label: "Mexico -> United States (USMCA)",
    origin: "MX",
    destination: "US",
    originPort: "Monterrey / Laredo Cross-Border",
    destPort: "Laredo, TX (USLRD)",
    ftaName: "USMCA Certificate of Origin",
    ftaDiscountPct: 1.0,
    extraTariffRate: 0,
    extraTariffLabel: "0% under qualifying USMCA rules of origin",
    vatRate: 0,
    vatLabel: "US Federal Import VAT (0%)",
    mpfRate: 0,
    mpfMinUsd: 0,
    mpfMaxUsd: 0,
    hmfOceanRate: 0,
    brokerageUsd: 120,
    oceanLclPerKg: 0.18,
    oceanFclPerKg: 0.12,
    airPerKg: 2.40,
    transitOceanDays: "3-6 days (truck/rail)",
    transitAirDays: "1-2 days",
    deMinimisNote: "USMCA-originating shipments are exempt from MFN duty and US MPF.",
  },
  {
    id: "DE-US",
    label: "Germany -> United States",
    origin: "DE",
    destination: "US",
    originPort: "Hamburg / Bremerhaven (DEHAM)",
    destPort: "New York / Newark (USNYC)",
    ftaName: null,
    ftaDiscountPct: 0,
    extraTariffRate: 0.10,
    extraTariffLabel: "US Reciprocal Baseline Tariff (10%)",
    vatRate: 0,
    vatLabel: "US Federal Import VAT (0%)",
    mpfRate: 0.003464,
    mpfMinUsd: 32.71,
    mpfMaxUsd: 634.62,
    hmfOceanRate: 0.00125,
    brokerageUsd: 160,
    oceanLclPerKg: 0.35,
    oceanFclPerKg: 0.20,
    airPerKg: 4.20,
    transitOceanDays: "12-18 days",
    transitAirDays: "2-4 days",
    deMinimisNote: "Transatlantic MFN + baseline surcharge; CE-to-FCC/UL crosswalk required for electronics.",
  },
];

export const HS_PRODUCTS = [
  {
    hsCode: "8715.00",
    name: "Baby Strollers & Carriages",
    category: "Baby & Kids Gear",
    unitWeightKg: 8.5,
    mfnUsRate: 0.044,
    mfnEuRate: 0.027,
    mfnUkRate: 0.027,
    recallPeerRelevant: true,
    compliance: [
      "US CPSC 16 CFR 1227 (Carriages & Strollers Safety Standard) + CPC",
      "CPSIA Tracking Label & Lead/Phthalates 3rd-party lab test",
      "EU EN 1888-1 / EN 1888-2 & CE/UKCA technical file",
    ],
  },
  {
    hsCode: "9403.70",
    name: "Baby Cribs & Nursery Furniture",
    category: "Baby & Kids Gear",
    unitWeightKg: 14.0,
    mfnUsRate: 0.0,
    mfnEuRate: 0.0,
    mfnUkRate: 0.0,
    recallPeerRelevant: true,
    compliance: [
      "US CPSC 16 CFR 1219/1220 (Full-Size & Non-Full-Size Cribs) + CPC",
      "Anti-tip & slat-spacing ASTM F1169 certification",
      "Lacey Act / EUDR timber origin declaration if wood components used",
    ],
  },
  {
    hsCode: "9503.00",
    name: "Children's Toys & Play Mats",
    category: "Baby & Kids Gear",
    unitWeightKg: 1.2,
    mfnUsRate: 0.0,
    mfnEuRate: 0.047,
    mfnUkRate: 0.04,
    recallPeerRelevant: true,
    compliance: [
      "US ASTM F963 Toy Safety Standard + CPSC Children's Product Certificate",
      "Small parts choking hazard labeling (16 CFR 1501)",
      "EU EN 71 Parts 1-3 & CE Mark",
    ],
  },
  {
    hsCode: "8507.60",
    name: "Lithium-Ion Power Banks & Battery Packs",
    category: "Consumer Electronics",
    unitWeightKg: 0.45,
    mfnUsRate: 0.034,
    mfnEuRate: 0.027,
    mfnUkRate: 0.02,
    recallPeerRelevant: false,
    compliance: [
      "UN38.3 Transport Test Summary + MSDS (Dangerous Goods Class 9)",
      "UL 2056 (US) / IEC 62133-2 (EU/UK) battery safety certification",
      "FCC Part 15 Subpart B & EU Battery Regulation (EU) 2023/1542",
    ],
  },
  {
    hsCode: "6109.10",
    name: "Cotton T-Shirts & Knit Apparel",
    category: "Apparel & Textiles",
    unitWeightKg: 0.25,
    mfnUsRate: 0.165,
    mfnEuRate: 0.12,
    mfnUkRate: 0.12,
    recallPeerRelevant: false,
    compliance: [
      "FTC Fiber Content, Country of Origin & Care Labeling (US)",
      "EVFTA/UKVFTA fabric-forward rule of origin documentation for 0% duty",
      "REACH AZO-dye & formaldehyde chemical limits (EU)",
    ],
  },
  {
    hsCode: "6403.99",
    name: "Leather & Athletic Footwear",
    category: "Apparel & Textiles",
    unitWeightKg: 0.95,
    mfnUsRate: 0.085,
    mfnEuRate: 0.08,
    mfnUkRate: 0.08,
    recallPeerRelevant: false,
    compliance: [
      "CBP Footwear Interim Invoice (material composition breakdown)",
      "EU Footwear Labelling Directive 94/11/EC pictograms",
      "REACH Chromium VI & DMF testing",
    ],
  },
  {
    hsCode: "9403.60",
    name: "Wooden Home & Office Furniture",
    category: "Home & Living",
    unitWeightKg: 18.5,
    mfnUsRate: 0.0,
    mfnEuRate: 0.0,
    mfnUkRate: 0.0,
    recallPeerRelevant: false,
    compliance: [
      "US Lacey Act Plant & Plant Product Declaration (PPQ 505)",
      "EPA TSCA Title VI formaldehyde compliance (composite wood)",
      "EU Deforestation Regulation (EUDR) geolocation due diligence",
    ],
  },
  {
    hsCode: "8518.30",
    name: "Wireless Earbuds & Headphones",
    category: "Consumer Electronics",
    unitWeightKg: 0.18,
    mfnUsRate: 0.0,
    mfnEuRate: 0.0,
    mfnUkRate: 0.0,
    recallPeerRelevant: false,
    compliance: [
      "FCC ID (Bluetooth RF Part 15.247) & RoHS 3 compliance",
      "EU CE RED (Radio Equipment Directive 2014/53/EU) + WEEE registration",
      "UN38.3 lithium coin/polymer cell summary",
    ],
  },
  {
    hsCode: "7323.93",
    name: "Stainless Steel Insulated Bottles",
    category: "Home & Living",
    unitWeightKg: 0.42,
    mfnUsRate: 0.02,
    mfnEuRate: 0.032,
    mfnUkRate: 0.02,
    recallPeerRelevant: false,
    compliance: [
      "US FDA 21 CFR food-contact materials compliance + Prop 65 lead-free",
      "EU EC 1935/2004 & German LFGB food-contact test report",
    ],
  },
  {
    hsCode: "3924.10",
    name: "Silicone Kitchen & Baby Feeding Ware",
    category: "Baby & Kids Gear",
    unitWeightKg: 0.30,
    mfnUsRate: 0.034,
    mfnEuRate: 0.065,
    mfnUkRate: 0.06,
    recallPeerRelevant: true,
    compliance: [
      "US FDA 21 CFR 177.2600 (food-grade silicone) + CPSIA if marketed for infants",
      "EU EC 1935/2004 & LFGB volatile organic matter test",
    ],
  },
  {
    hsCode: "0901.21",
    name: "Roasted Specialty Coffee Beans",
    category: "Food & Agriculture",
    unitWeightKg: 1.0,
    mfnUsRate: 0.0,
    mfnEuRate: 0.075,
    mfnUkRate: 0.06,
    recallPeerRelevant: false,
    compliance: [
      "US FDA Facility Registration + Prior Notice before arrival",
      "EUDR deforestation-free geolocation polygon (EU imports)",
      "Phytosanitary certificate & nutrition/allergen labeling",
    ],
  },
  {
    hsCode: "8471.30",
    name: "Portable Computing & USB-C Docks",
    category: "Consumer Electronics",
    unitWeightKg: 0.35,
    mfnUsRate: 0.0,
    mfnEuRate: 0.0,
    mfnUkRate: 0.0,
    recallPeerRelevant: false,
    compliance: [
      "FCC Supplier's Declaration of Conformity (SDoC)",
      "EU CE EMC / LVD / RoHS 3 + USB-IF PD safety",
    ],
  },
];

export const SHIPPING_MODES = ["ocean_lcl", "ocean_fcl", "air_express"];

export const SITE_FACTS = {
  siteName: "TradeLane Desk",
  tagline: "Open Agentic Cross-Border Landed-Cost, Tariff & Safety Compliance Workbench",
  tariffDataEdition: "2026 Q4 Reference Schedule (US HTS / EU TARIC / UK Global Tariff)",
  peerRecallPartner: {
    name: "Recalled?",
    url: "https://chen931222.github.io/recalled/",
    networkUrl: "https://chen931222.github.io/recalled/recall_check",
    purpose: "Screens baby and kids gear against 3,339 official U.S. CPSC and Health Canada recall notices after visitor consent.",
  },
  communityLibrary: {
    name: "oaw-receipt.mjs",
    path: "./lib/oaw-receipt.mjs",
    description: "Zero-dependency WebCrypto SHA-256 receipt signer, verifier, and sly_data redactor for Open Agentic Web builders.",
  },
  unsupported: [
    "Binding customs rulings (CBP CROSS / EU BTI)",
    "Live freight carrier bookings or customs broker filing",
    "Real-time FX settlement or payment processing",
    "Anti-dumping / countervailing duty (AD/CVD) case-specific legal determinations",
  ],
};

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

export class TradeEngine {
  static getCorridor(corridorId) {
    return TRADE_CORRIDORS.find((c) => c.id === corridorId) || null;
  }

  static getProduct(hsCode) {
    return HS_PRODUCTS.find((p) => p.hsCode === hsCode) || null;
  }

  static getMfnRate(corridor, product) {
    if (corridor.destination === "US") return product.mfnUsRate;
    if (corridor.destination === "EU") return product.mfnEuRate;
    if (corridor.destination === "UK") return product.mfnUkRate;
    return product.mfnUsRate;
  }

  /**
   * Deterministic landed-cost waterfall calculator.
   * Refuses invalid inputs by returning { ok: false, reason, field } without throwing.
   */
  static calculateLandedCost(input) {
    const corridor = TradeEngine.getCorridor(input.corridorId);
    if (!corridor) {
      return { ok: false, field: "corridorId", reason: `Unknown trade corridor "${input.corridorId}". Choose one of: ${TRADE_CORRIDORS.map((c) => c.id).join(", ")}.` };
    }
    const product = TradeEngine.getProduct(input.hsCode);
    if (!product) {
      return { ok: false, field: "hsCode", reason: `Unknown HS code "${input.hsCode}". Choose one of: ${HS_PRODUCTS.map((p) => p.hsCode).join(", ")}.` };
    }
    const quantity = Number(input.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100000) {
      return { ok: false, field: "quantity", reason: "Quantity must be a whole number between 1 and 100,000 units." };
    }
    const unitFobUsd = Number(input.unitFobUsd);
    if (!Number.isFinite(unitFobUsd) || unitFobUsd <= 0 || unitFobUsd > 50000) {
      return { ok: false, field: "unitFobUsd", reason: "Unit FOB cost (USD) must be greater than 0 and at most 50,000." };
    }
    const shippingMode = input.shippingMode || "ocean_lcl";
    if (!SHIPPING_MODES.includes(shippingMode)) {
      return { ok: false, field: "shippingMode", reason: `Shipping mode must be one of: ${SHIPPING_MODES.join(", ")}.` };
    }
    const hasOriginCert = Boolean(input.hasOriginCert);
    const targetRetailUsd = input.targetRetailUsd !== undefined && input.targetRetailUsd !== null && input.targetRetailUsd !== ""
      ? Number(input.targetRetailUsd)
      : null;
    if (targetRetailUsd !== null && (!Number.isFinite(targetRetailUsd) || targetRetailUsd <= 0)) {
      return { ok: false, field: "targetRetailUsd", reason: "Target retail price (USD) must be a positive number." };
    }

    const totalWeightKg = round2(quantity * product.unitWeightKg);
    const fobTotalUsd = round2(quantity * unitFobUsd);

    let ratePerKg = corridor.oceanLclPerKg;
    let transitWindow = corridor.transitOceanDays;
    if (shippingMode === "ocean_fcl") {
      ratePerKg = corridor.oceanFclPerKg;
    } else if (shippingMode === "air_express") {
      ratePerKg = corridor.airPerKg;
      transitWindow = corridor.transitAirDays;
    }

    const freightUsd = round2(Math.max(shippingMode === "air_express" ? 95 : 180, totalWeightKg * ratePerKg));
    const insuranceUsd = round2((fobTotalUsd + freightUsd) * 0.0035);
    const cifValueUsd = round2(fobTotalUsd + freightUsd + insuranceUsd);

    // US customs valuation uses FOB; EU/UK customs valuation uses CIF
    const customsBasisUsd = corridor.destination === "US" ? fobTotalUsd : cifValueUsd;
    const baseMfnRate = TradeEngine.getMfnRate(corridor, product);
    const ftaApplied = Boolean(hasOriginCert && corridor.ftaName && corridor.ftaDiscountPct > 0);
    const effectiveMfnRate = ftaApplied ? round2(baseMfnRate * (1 - corridor.ftaDiscountPct) * 10000) / 10000 : baseMfnRate;

    const mfnDutyUsd = round2(customsBasisUsd * effectiveMfnRate);
    const extraTariffUsd = round2(customsBasisUsd * corridor.extraTariffRate);
    const totalDutyUsd = round2(mfnDutyUsd + extraTariffUsd);

    const vatBasisUsd = round2(cifValueUsd + totalDutyUsd);
    const importVatUsd = round2(vatBasisUsd * corridor.vatRate);

    let mpfUsd = 0;
    if (corridor.mpfRate > 0) {
      mpfUsd = round2(Math.min(corridor.mpfMaxUsd, Math.max(corridor.mpfMinUsd, fobTotalUsd * corridor.mpfRate)));
    }
    const hmfUsd = shippingMode !== "air_express" && corridor.hmfOceanRate > 0
      ? round2(fobTotalUsd * corridor.hmfOceanRate)
      : 0;
    const brokerageUsd = corridor.brokerageUsd;
    const feesTotalUsd = round2(mpfUsd + hmfUsd + brokerageUsd);

    const totalLandedUsd = round2(cifValueUsd + totalDutyUsd + importVatUsd + feesTotalUsd);
    const landedPerUnitUsd = round2(totalLandedUsd / quantity);
    const landedExVatPerUnitUsd = round2((totalLandedUsd - importVatUsd) / quantity);
    const dutySharePct = round2(((totalDutyUsd + importVatUsd + feesTotalUsd) / totalLandedUsd) * 100);

    let margin = null;
    if (targetRetailUsd !== null) {
      const grossProfitPerUnitUsd = round2(targetRetailUsd - landedPerUnitUsd);
      const grossMarginPct = round2((grossProfitPerUnitUsd / targetRetailUsd) * 100);
      const totalGrossProfitUsd = round2(grossProfitPerUnitUsd * quantity);
      margin = {
        targetRetailUsd: round2(targetRetailUsd),
        grossProfitPerUnitUsd,
        grossMarginPct,
        totalGrossProfitUsd,
        profitable: grossProfitPerUnitUsd > 0,
      };
    }

    return {
      ok: true,
      inputs: {
        corridorId: corridor.id,
        corridorLabel: corridor.label,
        hsCode: product.hsCode,
        productName: product.name,
        category: product.category,
        quantity,
        unitFobUsd: round2(unitFobUsd),
        shippingMode,
        hasOriginCert,
        targetRetailUsd,
      },
      logistics: {
        originPort: corridor.originPort,
        destPort: corridor.destPort,
        totalWeightKg,
        transitWindow,
        ftaApplied,
        ftaName: corridor.ftaName,
      },
      waterfall: {
        fobTotalUsd,
        freightUsd,
        insuranceUsd,
        cifValueUsd,
        customsBasisUsd,
        baseMfnRatePct: round2(baseMfnRate * 100),
        effectiveMfnRatePct: round2(effectiveMfnRate * 100),
        mfnDutyUsd,
        extraTariffRatePct: round2(corridor.extraTariffRate * 100),
        extraTariffLabel: corridor.extraTariffLabel,
        extraTariffUsd,
        totalDutyUsd,
        vatRatePct: round2(corridor.vatRate * 100),
        vatLabel: corridor.vatLabel,
        importVatUsd,
        mpfUsd,
        hmfUsd,
        brokerageUsd,
        feesTotalUsd,
        totalLandedUsd,
        landedPerUnitUsd,
        landedExVatPerUnitUsd,
        dutyAndFeesSharePct: dutySharePct,
      },
      margin,
      compliance: product.compliance,
      recallPeerRelevant: product.recallPeerRelevant,
      deMinimisNote: corridor.deMinimisNote,
    };
  }
}
