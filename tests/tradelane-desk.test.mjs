import test from "node:test";
import assert from "node:assert/strict";
import { App } from "../script.js";
import { TradeEngine } from "../js/trade-data.js";
import { registerActions as registerSiteActions } from "../site-actions.js";
import { registerActions as registerBridgeActions } from "../bridge/bridge-actions.js";
import { AssistantMount } from "../site.js";
import { createReceipt, verifyReceipt, redactSlyData } from "../lib/oaw-receipt.mjs";

function collectRegistry(registerFn) {
  const map = new Map();
  registerFn({
    register(def) {
      map.set(def.name, def);
    },
  });
  return map;
}

test("site actions register all 4 typed tools with expected effects", () => {
  const reg = collectRegistry(registerSiteActions);
  assert.deepEqual([...reg.keys()].sort(), [
    "calculate_landed_cost",
    "configure_shipment",
    "get_desk_state",
    "seal_quote_receipt",
  ]);
  assert.equal(reg.get("get_desk_state").effect, "read");
  assert.equal(reg.get("calculate_landed_cost").effect, "read");
  assert.equal(reg.get("configure_shipment").effect, "write");
  assert.equal(reg.get("seal_quote_receipt").effect, "irreversible");
});

test("bridge shares only public read actions with callerOrigins ['*']", () => {
  const reg = collectRegistry(registerBridgeActions);
  assert.deepEqual([...reg.keys()].sort(), ["calculate_landed_cost", "get_desk_state"]);
  for (const def of reg.values()) {
    assert.equal(def.effect, "read");
    assert.equal(def.availability, "bridge");
    assert.deepEqual(def.callerOrigins, ["*"]);
  }
  const res = reg.get("calculate_landed_cost").execute({
    corridorId: "VN-EU",
    hsCode: "6109.10",
    quantity: 400,
    unitFobUsd: 6.5,
    shippingMode: "ocean_lcl",
    hasOriginCert: true,
    targetRetailUsd: 24,
  });
  assert.equal(res.ok, true);
  assert.equal(res.logistics.ftaApplied, true);
  assert.equal(res.waterfall.effectiveMfnRatePct, 0);
  assert.ok(res.waterfall.totalLandedUsd > 0);
});

test("configure_shipment updates version and rejects bad input without mutating", () => {
  const before = App.page.getState().version;
  const bad = App.page.configureShipment({ corridorId: "INVALID-LANE" });
  assert.equal(bad.ok, false);
  assert.equal(App.page.getState().version, before);

  const ok = App.page.configureShipment({
    corridorId: "VN-US",
    hsCode: "8715.00",
    quantity: 300,
    unitFobUsd: 42,
    targetRetailUsd: 119,
    shippingMode: "ocean_lcl",
    hasOriginCert: false,
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.version, before + 1);
  assert.equal(ok.calculation.inputs.quantity, 300);
});

test("seal_quote_receipt rejects stale version or total, succeeds on fresh state, and detects 1-byte tamper", async () => {
  const state = App.page.getState();
  const total = state.calculation.waterfall.totalLandedUsd;

  const staleVer = await App.page.sealQuoteReceipt({
    importerName: "TuNguyen Trading LLC",
    expectedVersion: state.version - 1,
    expectedTotalLandedUsd: total,
  });
  assert.equal(staleVer.ok, false);
  assert.equal(staleVer.field, "expectedVersion");

  const staleTotal = await App.page.sealQuoteReceipt({
    importerName: "TuNguyen Trading LLC",
    expectedVersion: state.version,
    expectedTotalLandedUsd: total + 50,
  });
  assert.equal(staleTotal.ok, false);
  assert.equal(staleTotal.field, "expectedTotalLandedUsd");

  const dlg = AssistantMount.dialogContent({
    action: "seal_quote_receipt",
    origin: "https://tmk202.github.io",
    effect: "irreversible",
    arguments: {
      importerName: "TuNguyen Trading LLC",
      expectedVersion: state.version,
      expectedTotalLandedUsd: total,
    },
  });
  assert.equal(dlg.refusal, undefined);
  assert.equal(dlg.details.Importer, "TuNguyen Trading LLC");

  const sealed = await App.page.sealQuoteReceipt({
    importerName: "TuNguyen Trading LLC",
    expectedVersion: state.version,
    expectedTotalLandedUsd: total,
  });
  assert.equal(sealed.ok, true);
  assert.match(sealed.receipt.sha256, /^[0-9a-f]{64}$/);
  assert.ok(sealed.receipt.redactedSlyKeys.includes("unitFobUsd"));

  const v1 = await App.page.verifyReceiptById(sealed.receipt.receiptId);
  assert.equal(v1.valid, true);

  App.page.simulateTamperById(sealed.receipt.receiptId);
  const v2 = await App.page.verifyReceiptById(sealed.receipt.receiptId);
  assert.equal(v2.valid, false);
});

test("oaw-receipt library redacts sly_data and verifies canonical SHA-256", async () => {
  const { sanitized, redactedKeys } = redactSlyData({
    corridorId: "VN-US",
    supplierName: "Secret Factory",
    unitFobUsd: 42,
  });
  assert.deepEqual(sanitized, { corridorId: "VN-US" });
  assert.deepEqual(redactedKeys.sort(), ["supplierName", "unitFobUsd"]);

  const receipt = await createReceipt({
    receiptId: "TEST-001",
    action: "seal_quote_receipt",
    origin: "https://tmk202.github.io",
    payload: { totalLandedUsd: 12345.67 },
    redactedSlyKeys: redactedKeys,
  });
  assert.equal((await verifyReceipt(receipt)).valid, true);
  const mutated = { ...receipt, payload: { totalLandedUsd: 12345.66 } };
  assert.equal((await verifyReceipt(mutated)).valid, false);
});

test("TradeEngine EVFTA saves MFN duty vs CN-US Section 301", () => {
  const vnEu = TradeEngine.calculateLandedCost({
    corridorId: "VN-EU",
    hsCode: "6109.10",
    quantity: 1000,
    unitFobUsd: 7,
    hasOriginCert: true,
  });
  const cnUs = TradeEngine.calculateLandedCost({
    corridorId: "CN-US",
    hsCode: "6109.10",
    quantity: 1000,
    unitFobUsd: 7,
    hasOriginCert: false,
  });
  assert.equal(vnEu.waterfall.mfnDutyUsd, 0);
  assert.ok(cnUs.waterfall.totalDutyUsd > 2500);
});
