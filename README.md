# TradeLane Desk

**Open Agentic Cross-Border Landed-Cost, Tariff & Safety Compliance Workbench**

Live site: **https://tmk202.github.io/tradelane-desk/**
Network URL: **https://tmk202.github.io/tradelane-desk/tradelane_desk**
Manifest: **https://tmk202.github.io/tradelane-desk/agent-manifest.json**

Built for the **Cognizant Open Agentic Web Challenge** (MVP Profile 0.3, Apache-2.0).

## What It Solves

Small and medium cross-border importers and exporters frequently get blindsided by stacked duties (MFN + Section 301 + reciprocal tariffs + import VAT + customs MPF/HMF/brokerage) and product safety recalls before wiring supplier deposits.

TradeLane Desk solves this with an **open, browser-native agentic website**:

1. **Zero-Key Deterministic Workbench:** Works immediately in any browser with zero API key across **8 real trade corridors** (`VN-US`, `VN-EU` EVFTA, `VN-UK` UKVFTA, `CN-US` Section 301, `CN-EU`, `IN-US`, `MX-US` USMCA, `DE-US`) and **12 HS-6 product categories**, computing a full landed-cost waterfall, gross margin, and mandatory compliance checklist.
2. **Browser-Local `sly_data` Privacy Boundary:** Commercial trade secrets (`supplierName`, `unitFobUsd`, `targetRetailUsd`) stay browser-local (deny-by-default) and are automatically redacted before peer calls and inside peer-shareable receipts.
3. **3-Agent Neuro SAN Network (BYOK / Mozilla Otari / OpenRouter):**
   - `tradelane_coordinator` (front agent)
   - `tariff_analyst` (read-only multi-corridor & FTA specialist)
   - `quote_sealer` (isolated irreversible SHA-256 receipt specialist behind a custom browser confirmation dialog)
4. **Live Cross-Origin Peer Interoperability (Two-Way):**
   - **Outbound peer call (after visitor consent card):** Calls live community peer **[Recalled?](https://chen931222.github.io/recalled/)** (`https://chen931222.github.io/recalled/recall_check`) to screen baby & kids gear imports against 3,339 U.S. CPSC and Health Canada recall notices without leaking private FOB/supplier `sly_data`.
   - **Inbound peer bridge (`callerOrigins: ["*"]`):** Any agentic website can call TradeLane Desk's public `bridge/action-bridge.html` for `get_desk_state` and `calculate_landed_cost`.
5. **Reusable Open-Source Community Library (`lib/oaw-receipt.mjs`):** Zero-dependency ES module for WebCrypto SHA-256 canonical receipt signing, 1-byte tamper verification, and `sly_data` redaction that any Open Agentic Web builder can drop into their own site.

## Local Development & Verification

```sh
# Run unit tests (Node 22+)
node --test "tests/*.test.mjs"

# Rebuild / check Open Agentic Web network & discovery files
node ../spec-repo/skills/agentify-website/scripts/build_network.mjs \
  tradelane_desk.hocon --manifest agent-manifest.json --check

# Serve locally with CORS headers
node ../spec-repo/skills/agentify-website/scripts/serve_site.mjs . --port 8080
```

## License

Apache License 2.0 (see `LICENSE`).
