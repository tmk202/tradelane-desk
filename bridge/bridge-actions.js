/**
 * bridge/bridge-actions.js — Public read-only actions shared with ANY peer agent site.
 *
 * Runs inside a hidden iframe on TradeLane Desk's origin with zero access to any visitor's
 * private sly_data or workbench session.
 */

import {
  TRADE_CORRIDORS,
  HS_PRODUCTS,
  SHIPPING_MODES,
  SITE_FACTS,
  TradeEngine,
} from "../js/trade-data.js";

class BridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register(BridgeActions.getDeskStateAction());
    actions.register(BridgeActions.calculateLandedCostAction());
  }

  static getDeskStateAction() {
    return {
      name: "get_desk_state",
      description:
        "Read TradeLane Desk's public trade corridors, 12 HS tariff schedules, and site facts (including unsupported items and links). Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => ({
        siteFacts: SITE_FACTS,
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
      }),
    };
  }

  static calculateLandedCostAction() {
    return {
      name: "calculate_landed_cost",
      description:
        "Calculate deterministic cross-border landed cost, MFN/FTA/Section 301 duty waterfall, import VAT, customs fees, and compliance requirements for any corridor and HS product.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["corridorId", "hsCode", "quantity", "unitFobUsd"],
        properties: {
          corridorId: {
            type: "string",
            enum: TRADE_CORRIDORS.map((c) => c.id),
            description: "Trade corridor ID.",
          },
          hsCode: {
            type: "string",
            enum: HS_PRODUCTS.map((p) => p.hsCode),
            description: "6-digit HS code.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            maximum: 100000,
            description: "Number of units.",
          },
          unitFobUsd: {
            type: "number",
            minimum: 0.01,
            maximum: 50000,
            description: "Unit FOB price in USD.",
          },
          shippingMode: {
            type: "string",
            enum: [...SHIPPING_MODES],
            description: "Shipping mode: ocean_lcl, ocean_fcl, or air_express.",
          },
          hasOriginCert: {
            type: "boolean",
            description: "Qualifying FTA Certificate of Origin flag.",
          },
          targetRetailUsd: {
            type: "number",
            minimum: 0.01,
            description: "Optional target retail price in USD.",
          },
        },
      },
      execute: (args) => TradeEngine.calculateLandedCost(args),
    };
  }
}

export const registerActions = BridgeActions.registerActions;
