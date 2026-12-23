/**
 * script.js — TradeLane Desk workbench controller & exported App.page state store.
 *
 * Both the manual UI controls and the Open Agentic Web runtime (via site-actions.js)
 * call the exact same methods on App.page, guaranteeing single-source-of-truth behavior.
 */

import {
  TRADE_CORRIDORS,
  HS_PRODUCTS,
  SHIPPING_MODES,
  SITE_FACTS,
  TradeEngine,
} from "./js/trade-data.js";
import { createReceipt, verifyReceipt, redactSlyData } from "./lib/oaw-receipt.mjs";

const DEFAULT_SHIPMENT = {
  corridorId: "VN-US",
  hsCode: "8715.00",
  quantity: 250,
  unitFobUsd: 42.0,
  targetRetailUsd: 119.0,
  shippingMode: "ocean_lcl",
  hasOriginCert: true,
  supplierName: "Saigon Precision Mobility Co. (private sly_data)",
};

class TradeLanePage {
  constructor() {
    this.version = 1;
    this.shipment = { ...DEFAULT_SHIPMENT };
    this.lastCalculation = TradeEngine.calculateLandedCost(this.shipment);
    this.receipts = [];
    this.receiptCounter = 0;
  }

  corridorIds() {
    return TRADE_CORRIDORS.map((c) => c.id);
  }

  hsCodes() {
    return HS_PRODUCTS.map((p) => p.hsCode);
  }

  shippingModes() {
    return [...SHIPPING_MODES];
  }

  /**
   * Read the full current desk state (catalogs, active shipment, calculation, version, receipts).
   */
  getState() {
    return {
      siteFacts: SITE_FACTS,
      version: this.version,
      corridors: TRADE_CORRIDORS.map((c) => ({
        id: c.id,
        label: c.label,
        origin: c.origin,
        destination: c.destination,
        ftaName: c.ftaName,
        extraTariffRatePct: Math.round(c.extraTariffRate * 10000) / 100,
        vatRatePct: Math.round(c.vatRate * 10000) / 100,
        transitOceanDays: c.transitOceanDays,
        transitAirDays: c.transitAirDays,
      })),
      products: HS_PRODUCTS.map((p) => ({
        hsCode: p.hsCode,
        name: p.name,
        category: p.category,
        unitWeightKg: p.unitWeightKg,
        mfnUsRatePct: Math.round(p.mfnUsRate * 10000) / 100,
        mfnEuRatePct: Math.round(p.mfnEuRate * 10000) / 100,
        mfnUkRatePct: Math.round(p.mfnUkRate * 10000) / 100,
        recallPeerRelevant: p.recallPeerRelevant,
      })),
      activeShipment: {
        corridorId: this.shipment.corridorId,
        hsCode: this.shipment.hsCode,
        quantity: this.shipment.quantity,
        unitFobUsd: this.shipment.unitFobUsd,
        targetRetailUsd: this.shipment.targetRetailUsd,
        shippingMode: this.shipment.shippingMode,
        hasOriginCert: this.shipment.hasOriginCert,
        slyDataProtected: ["supplierName", "unitFobUsd", "targetRetailUsd"],
      },
      calculation: this.lastCalculation,
      sealedReceipts: this.receipts.map((r) => ({
        receiptId: r.receiptId,
        issuedAt: r.issuedAt,
        corridorId: r.payload.corridorId,
        hsCode: r.payload.hsCode,
        quantity: r.payload.quantity,
        totalLandedUsd: r.payload.totalLandedUsd,
        landedPerUnitUsd: r.payload.landedPerUnitUsd,
        sha256: r.sha256,
        tampered: Boolean(r._tampered),
      })),
    };
  }

  /**
   * Reversible write: update workbench parameters and recalculate the landed-cost waterfall.
   */
  configureShipment(patch) {
    const candidate = {
      ...this.shipment,
      ...(patch.corridorId !== undefined ? { corridorId: patch.corridorId } : {}),
      ...(patch.hsCode !== undefined ? { hsCode: patch.hsCode } : {}),
      ...(patch.quantity !== undefined ? { quantity: Number(patch.quantity) } : {}),
      ...(patch.unitFobUsd !== undefined ? { unitFobUsd: Number(patch.unitFobUsd) } : {}),
      ...(patch.targetRetailUsd !== undefined ? { targetRetailUsd: patch.targetRetailUsd === "" || patch.targetRetailUsd === null ? null : Number(patch.targetRetailUsd) } : {}),
      ...(patch.shippingMode !== undefined ? { shippingMode: patch.shippingMode } : {}),
      ...(patch.hasOriginCert !== undefined ? { hasOriginCert: Boolean(patch.hasOriginCert) } : {}),
      ...(patch.supplierName !== undefined ? { supplierName: String(patch.supplierName) } : {}),
    };

    const calc = TradeEngine.calculateLandedCost(candidate);
    if (!calc.ok) {
      return { ok: false, field: calc.field, reason: calc.reason };
    }

    this.shipment = candidate;
    this.lastCalculation = calc;
    this.version += 1;
    this.render();
    return {
      ok: true,
      version: this.version,
      calculation: this.lastCalculation,
    };
  }

  /**
   * Read-only pre-check called before opening the confirmation dialog and before sealing.
   */
  checkSealQuote(args) {
    const importerName = String(args.importerName || "").trim();
    if (!importerName || importerName.length > 80) {
      return { ok: false, field: "importerName", reason: "Please provide an importer or company name (1-80 characters)." };
    }
    if (!this.lastCalculation || !this.lastCalculation.ok) {
      return { ok: false, field: "shipment", reason: "Configure a valid shipment before sealing a quote receipt." };
    }
    if (Number(args.expectedVersion) !== this.version) {
      return {
        ok: false,
        field: "expectedVersion",
        reason: `The shipment changed on the page (current version is ${this.version}, expected ${args.expectedVersion}). Read the desk state again before sealing.`,
      };
    }
    const currentTotal = this.lastCalculation.waterfall.totalLandedUsd;
    if (Math.abs(Number(args.expectedTotalLandedUsd) - currentTotal) > 0.01) {
      return {
        ok: false,
        field: "expectedTotalLandedUsd",
        reason: `Total landed cost is now $${currentTotal.toFixed(2)}, which differs from the $${Number(args.expectedTotalLandedUsd).toFixed(2)} shown earlier. Confirm the updated total first.`,
      };
    }
    return {
      ok: true,
      importerName,
      version: this.version,
      totalLandedUsd: currentTotal,
      landedPerUnitUsd: this.lastCalculation.waterfall.landedPerUnitUsd,
      corridorLabel: this.lastCalculation.inputs.corridorLabel,
      productName: this.lastCalculation.inputs.productName,
      hsCode: this.lastCalculation.inputs.hsCode,
      quantity: this.lastCalculation.inputs.quantity,
      shippingMode: this.lastCalculation.inputs.shippingMode,
    };
  }

  /**
   * Irreversible action: lock the current landed-cost quote into a SHA-256 verifiable receipt.
   */
  async sealQuoteReceipt(args) {
    const check = this.checkSealQuote(args);
    if (!check.ok) {
      return check;
    }

    this.receiptCounter += 1;
    const receiptId = `TLD-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${String(this.receiptCounter).padStart(3, "0")}`;
    const { redactedKeys } = redactSlyData(this.shipment);
    const origin = typeof location !== "undefined" && location.origin ? location.origin : "https://tmk202.github.io";

    const receipt = await createReceipt({
      receiptId,
      action: "seal_quote_receipt",
      origin,
      redactedSlyKeys: redactedKeys,
      payload: {
        importerName: check.importerName,
        corridorId: this.shipment.corridorId,
        corridorLabel: this.lastCalculation.inputs.corridorLabel,
        hsCode: this.shipment.hsCode,
        productName: this.lastCalculation.inputs.productName,
        quantity: this.shipment.quantity,
        shippingMode: this.shipment.shippingMode,
        hasOriginCert: this.shipment.hasOriginCert,
        totalDutyUsd: this.lastCalculation.waterfall.totalDutyUsd,
        importVatUsd: this.lastCalculation.waterfall.importVatUsd,
        feesTotalUsd: this.lastCalculation.waterfall.feesTotalUsd,
        totalLandedUsd: this.lastCalculation.waterfall.totalLandedUsd,
        landedPerUnitUsd: this.lastCalculation.waterfall.landedPerUnitUsd,
        note: "Private supplierName, unitFobUsd, and targetRetailUsd are redacted from peer-shareable receipt payload.",
      },
    });

    this.receipts.unshift(receipt);
    this.version += 1;
    this.render();
    return {
      ok: true,
      version: this.version,
      receipt,
    };
  }

  async verifyReceiptById(receiptId) {
    const r = this.receipts.find((item) => item.receiptId === receiptId);
    if (!r) return { valid: false, reason: "Receipt not found." };
    const { _tampered, ...clean } = r;
    return verifyReceipt(clean);
  }

  simulateTamperById(receiptId) {
    const r = this.receipts.find((item) => item.receiptId === receiptId);
    if (!r) return;
    r.payload.totalLandedUsd = Math.round((r.payload.totalLandedUsd - 1.0) * 100) / 100;
    r._tampered = true;
    this.render();
  }

  bindDom() {
    if (typeof document === "undefined") return;
    const corridorSel = document.getElementById("corridor-select");
    const hsSel = document.getElementById("hs-select");
    if (!corridorSel || !hsSel) return;

    corridorSel.innerHTML = TRADE_CORRIDORS.map(
      (c) => `<option value="${c.id}">${c.id} — ${c.label}</option>`,
    ).join("");
    hsSel.innerHTML = HS_PRODUCTS.map(
      (p) => `<option value="${p.hsCode}">${p.hsCode} — ${p.name} (${p.category})</option>`,
    ).join("");

    const syncFromForm = () => {
      const patch = {
        corridorId: document.getElementById("corridor-select").value,
        hsCode: document.getElementById("hs-select").value,
        quantity: Number(document.getElementById("qty-input").value),
        unitFobUsd: Number(document.getElementById("fob-input").value),
        targetRetailUsd: document.getElementById("retail-input").value,
        shippingMode: document.getElementById("mode-select").value,
        hasOriginCert: document.getElementById("fta-checkbox").checked,
        supplierName: document.getElementById("supplier-input").value,
      };
      const res = this.configureShipment(patch);
      const errEl = document.getElementById("form-error");
      if (errEl) errEl.textContent = res.ok ? "" : res.reason;
    };

    for (const id of ["corridor-select", "hs-select", "qty-input", "fob-input", "retail-input", "mode-select", "fta-checkbox", "supplier-input"]) {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("change", syncFromForm);
        if (el.tagName === "INPUT" && el.type !== "checkbox") {
          el.addEventListener("input", syncFromForm);
        }
      }
    }

    const sealBtn = document.getElementById("seal-quote-btn");
    if (sealBtn) {
      sealBtn.addEventListener("click", async () => {
        const importerInput = document.getElementById("importer-input");
        const importerName = (importerInput?.value || "TuNguyen Trading LLC").trim();
        const res = await this.sealQuoteReceipt({
          importerName,
          expectedVersion: this.version,
          expectedTotalLandedUsd: this.lastCalculation.waterfall.totalLandedUsd,
        });
        const errEl = document.getElementById("form-error");
        if (errEl) errEl.textContent = res.ok ? "" : res.reason;
      });
    }

    this.render();
  }

  render() {
    if (typeof document === "undefined") return;
    const setVal = (id, v) => {
      const el = document.getElementById(id);
      if (el && document.activeElement !== el) {
        if (el.type === "checkbox") el.checked = Boolean(v);
        else el.value = v ?? "";
      }
    };
    setVal("corridor-select", this.shipment.corridorId);
    setVal("hs-select", this.shipment.hsCode);
    setVal("qty-input", this.shipment.quantity);
    setVal("fob-input", this.shipment.unitFobUsd);
    setVal("retail-input", this.shipment.targetRetailUsd ?? "");
    setVal("mode-select", this.shipment.shippingMode);
    setVal("fta-checkbox", this.shipment.hasOriginCert);
    setVal("supplier-input", this.shipment.supplierName);

    const calc = this.lastCalculation;
    if (!calc || !calc.ok) return;
    const w = calc.waterfall;
    const fmt = (n) => `$${Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    const setText = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };

    setText("kpi-total-landed", fmt(w.totalLandedUsd));
    setText("kpi-per-unit", fmt(w.landedPerUnitUsd));
    setText("kpi-duty-fees", `${fmt(w.totalDutyUsd + w.importVatUsd + w.feesTotalUsd)} (${w.dutyAndFeesSharePct}%)`);
    setText(
      "kpi-margin",
      calc.margin ? `${calc.margin.grossMarginPct}% (${fmt(calc.margin.grossProfitPerUnitUsd)}/unit)` : "Set retail price",
    );
    setText("lane-meta", `${calc.logistics.originPort} -> ${calc.logistics.destPort} · ${calc.logistics.totalWeightKg} kg · Transit ${calc.logistics.transitWindow}`);

    const wfEl = document.getElementById("waterfall-rows");
    if (wfEl) {
      const rows = [
        ["FOB Merchandise Value", `${calc.inputs.quantity} units × ${fmt(calc.inputs.unitFobUsd)}`, w.fobTotalUsd],
        ["International Freight", `${calc.inputs.shippingMode.replace("_", " ").toUpperCase()} · ${calc.logistics.totalWeightKg} kg`, w.freightUsd],
        ["Marine Cargo Insurance", "0.35% of FOB + Freight", w.insuranceUsd],
        ["MFN Customs Duty", `${w.effectiveMfnRatePct}%${calc.logistics.ftaApplied ? ` (${calc.logistics.ftaName} applied, base ${w.baseMfnRatePct}%)` : ""}`, w.mfnDutyUsd],
        ["Additional Tariff", `${w.extraTariffRatePct}% — ${w.extraTariffLabel}`, w.extraTariffUsd],
        ["Import VAT / GST", `${w.vatRatePct}% — ${w.vatLabel}`, w.importVatUsd],
        ["Customs Fees & Brokerage", `MPF ${fmt(w.mpfUsd)} + HMF ${fmt(w.hmfUsd)} + Broker ${fmt(w.brokerageUsd)}`, w.feesTotalUsd],
      ];
      wfEl.innerHTML = rows
        .map(([label, detail, amount]) => {
          const pct = Math.max(1, Math.round((amount / w.totalLandedUsd) * 100));
          return `<tr>
            <td><strong>${label}</strong><div class="sub">${detail}</div></td>
            <td class="bar-cell"><div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div></td>
            <td class="num">${fmt(amount)}</td>
          </tr>`;
        })
        .join("");
    }

    const compEl = document.getElementById("compliance-list");
    if (compEl) {
      compEl.innerHTML = calc.compliance.map((item) => `<li>${item}</li>`).join("");
    }

    const recallBanner = document.getElementById("recall-peer-banner");
    if (recallBanner) {
      recallBanner.hidden = !calc.recallPeerRelevant;
    }

    const receiptsEl = document.getElementById("receipts-list");
    if (receiptsEl) {
      if (this.receipts.length === 0) {
        receiptsEl.innerHTML = `<p class="muted">No sealed quotes yet. Click "Seal SHA-256 Quote Receipt" or ask the assistant to seal your current quote.</p>`;
      } else {
        receiptsEl.innerHTML = this.receipts
          .map(
            (r) => `<div class="receipt-card" data-receipt="${r.receiptId}">
              <div class="receipt-head">
                <strong>${r.receiptId}</strong>
                <span>${r.payload.corridorId} · HS ${r.payload.hsCode} · ${fmt(r.payload.totalLandedUsd)}</span>
              </div>
              <div class="receipt-meta">Importer: ${r.payload.importerName} · Redacted sly_data: <code>${r.redactedSlyKeys.join(", ") || "none"}</code></div>
              <div class="receipt-hash">SHA-256: <code>${r.sha256}</code></div>
              <div class="receipt-actions">
                <button type="button" class="btn-sm verify-btn" data-id="${r.receiptId}">Verify Integrity</button>
                <button type="button" class="btn-sm warn tamper-btn" data-id="${r.receiptId}">Simulate 1-Byte Tamper (-$1)</button>
                <span class="verify-status" id="verify-${r.receiptId}"></span>
              </div>
            </div>`,
          )
          .join("");

        receiptsEl.querySelectorAll(".verify-btn").forEach((btn) => {
          btn.addEventListener("click", async () => {
            const id = btn.dataset.id;
            const res = await this.verifyReceiptById(id);
            const out = document.getElementById(`verify-${id}`);
            if (out) {
              out.textContent = res.valid ? "VALID — SHA-256 matches canonical payload" : "TAMPER DETECTED — SHA-256 mismatch!";
              out.className = `verify-status ${res.valid ? "ok" : "bad"}`;
            }
          });
        });

        receiptsEl.querySelectorAll(".tamper-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            this.simulateTamperById(btn.dataset.id);
          });
        });
      }
    }
  }
}

export class App {
  static page = new TradeLanePage();
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => App.page.bindDom());
  } else {
    App.page.bindDom();
  }
}
