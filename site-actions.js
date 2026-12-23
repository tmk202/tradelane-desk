/**
 * site-actions.js — Registers TradeLane Desk's typed operations with the browser runtime.
 */

import { App } from "./script.js";
import { TradeEngine } from "./js/trade-data.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getDeskStateAction());
    actions.register(SiteActions.calculateLandedCostAction());
    actions.register(SiteActions.configureShipmentAction());
    actions.register(SiteActions.sealQuoteReceiptAction());
  }

  static getDeskStateAction() {
    return {
      name: "get_desk_state",
      description:
        "Read the current TradeLane Desk state: all 8 trade corridors, 12 HS product tariff schedules, active shipment calculation, page version, sealed receipts, and site facts (including peer links). Call before answering about corridors, tariff rates, or the current shipment, and again in each turn that needs fresh state.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.getState(),
    };
  }

  static calculateLandedCostAction() {
    return {
      name: "calculate_landed_cost",
      description:
        "Run a pure read-only landed-cost, tariff waterfall, and margin calculation for any corridor, HS code, quantity, unit FOB USD, shipping mode, and FTA origin certificate flag without modifying the workbench.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["corridorId", "hsCode", "quantity", "unitFobUsd"],
        properties: {
          corridorId: {
            type: "string",
            enum: App.page.corridorIds(),
            description: "Trade corridor ID from website_get_desk_state.",
          },
          hsCode: {
            type: "string",
            enum: App.page.hsCodes(),
            description: "6-digit HS code from website_get_desk_state.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            maximum: 100000,
            description: "Number of units in the shipment.",
          },
          unitFobUsd: {
            type: "number",
            minimum: 0.01,
            maximum: 50000,
            description: "Unit FOB price in USD.",
          },
          shippingMode: {
            type: "string",
            enum: App.page.shippingModes(),
            description: "Shipping mode: ocean_lcl, ocean_fcl, or air_express.",
          },
          hasOriginCert: {
            type: "boolean",
            description: "Whether a qualifying FTA Certificate of Origin (EVFTA/UKVFTA/USMCA) is provided.",
          },
          targetRetailUsd: {
            type: "number",
            minimum: 0.01,
            description: "Optional target retail price per unit in USD for gross margin analysis.",
          },
        },
      },
      execute: (args) => TradeEngine.calculateLandedCost(args),
    };
  }

  static configureShipmentAction() {
    return {
      name: "configure_shipment",
      description:
        "Update the visible TradeLane Desk workbench inputs (corridor, HS code, quantity, unit FOB USD, target retail USD, shipping mode, or FTA origin certificate) and recalculate the waterfall. Reversible; does not seal a receipt. Returns the new version and calculation.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          corridorId: {
            type: "string",
            enum: App.page.corridorIds(),
            description: "Trade corridor ID.",
          },
          hsCode: {
            type: "string",
            enum: App.page.hsCodes(),
            description: "6-digit HS code.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            maximum: 100000,
            description: "Shipment quantity in units.",
          },
          unitFobUsd: {
            type: "number",
            minimum: 0.01,
            maximum: 50000,
            description: "Unit FOB price in USD (stored browser-local).",
          },
          targetRetailUsd: {
            type: "number",
            minimum: 0.01,
            description: "Target retail price in USD (stored browser-local).",
          },
          shippingMode: {
            type: "string",
            enum: App.page.shippingModes(),
            description: "Shipping mode: ocean_lcl, ocean_fcl, or air_express.",
          },
          hasOriginCert: {
            type: "boolean",
            description: "Qualifying FTA Certificate of Origin flag.",
          },
        },
      },
      execute: (args) => App.page.configureShipment(args),
    };
  }

  static sealQuoteReceiptAction() {
    return {
      name: "seal_quote_receipt",
      description:
        "Irreversibly seal the current landed-cost quote into a tamper-evident WebCrypto SHA-256 receipt with private sly_data fields redacted. First ask for importerName. In the same turn before calling, call website_get_desk_state to read the latest version and totalLandedUsd. The browser asks the visitor to confirm before sealing.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["importerName", "expectedVersion", "expectedTotalLandedUsd"],
        properties: {
          importerName: {
            type: "string",
            minLength: 1,
            maxLength: 80,
            description: "Importer or company name for the quote receipt.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 1,
            description: "Latest page version from website_get_desk_state or website_configure_shipment in this turn.",
          },
          expectedTotalLandedUsd: {
            type: "number",
            minimum: 0.01,
            description: "Exact totalLandedUsd from the latest calculation in this turn.",
          },
        },
      },
      execute: (args) => App.page.sealQuoteReceipt(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
