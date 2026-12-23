import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ActionRegistry } from "../runtime/actions.js";
import { AgentNetwork, validateNetwork } from "../runtime/kernel.js";
import { StubDocument } from "./stub_document.mjs";
import { StubOption } from "./stub_option.mjs";

const NETWORK_NAME = "fineprint_desk";
const BASE = "http://localhost:8080";

globalThis.document = StubDocument.fromHtml(
  await readFile(new URL("../index.html", import.meta.url), "utf8"),
  `${BASE}/`
);
globalThis.document.provide(".case-btn", []);
globalThis.Option = StubOption;

const { registerActions } = await import("../site-actions.js");
const { registerActions: registerBridgeActions } = await import("../bridge/bridge-actions.js");
const { AssistantMount } = await import("../site.js");

async function load() {
  const config = JSON.parse(await readFile(new URL(`../${NETWORK_NAME}.network.json`, import.meta.url), "utf8"));
  const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
  return { config, manifest, network: new AgentNetwork(config, NETWORK_NAME) };
}

async function createRegistry(registerFn) {
  const registry = new ActionRegistry();
  await registerFn({ register: registry.register.bind(registry, { base: BASE, network: NETWORK_NAME }) });
  return registry;
}

test("network passes validator, links to Rights Atlas, and isolates irreversible action", async () => {
  const { manifest, network } = await load();
  const issues = validateNetwork(network);
  assert.deepEqual(issues.errors, []);
  assert.ok(manifest.allowed_peers.includes("https://rights-atlas-oaw.vercel.app"));
  const front = network.getAgentSpec("desk_front");
  const fin = network.getAgentSpec("dispute_finalizer");
  assert.ok(front.tools.includes("https://rights-atlas-oaw.vercel.app/rights_atlas"));
  assert.ok(front.tools.includes("dispute_finalizer"));
  assert.ok(!front.tools.includes("website_finalize_dispute_packet"));
  assert.ok(fin.tools.includes("website_finalize_dispute_packet"));
});

test("bridge shares public list_clause_red_flags read action", async () => {
  const bridgeReg = await createRegistry(registerBridgeActions);
  const entries = Array.from(bridgeReg.entries.values());
  assert.equal(entries.length, 1);
  assert.equal(entries[0].name, "list_clause_red_flags");
  assert.equal(entries[0].effect, "read");
  assert.deepEqual(entries[0].callerOrigins, ["*"]);
});

test("analyze, draft, pre-check refusal, and confirm irreversible finalize work cleanly", async () => {
  const reg = await createRegistry(registerActions);
  const ref = (name) => reg.catalog({ base: BASE, network: NETWORK_NAME }).find((e) => e.name === name).ref;

  // Read initial state
  const st0 = (await reg.execute(reg.prepare({ kind: "action", action: ref("get_workspace_state"), arguments: {} }), Boolean, "t0"))[0].result;
  assert.equal(st0.activeCaseId, "flight_lhr_cdg");
  assert.ok(st0.analysis.flagCount >= 1);

  // Switch to gym case
  const st1 = (await reg.execute(reg.prepare({ kind: "action", action: ref("load_sample_case"), arguments: { caseId: "gym_auto_renewal" } }), Boolean, "t1"))[0].result;
  assert.equal(st1.activeCaseId, "gym_auto_renewal");
  assert.equal(st1.notice.amount, 360);

  // Draft with claimant name + citation
  const st2 = (await reg.execute(reg.prepare({ kind: "action", action: ref("draft_dispute_notice"), arguments: { claimantName: "Jordan Patel", citations: "UK Consumer Rights Act 2015 Section 62" } }), Boolean, "t2"))[0].result;
  assert.equal(st2.notice.claimantName, "Jordan Patel");

  // Stale version should refuse cleanly via reviewDetails
  const badReview = AssistantMount.reviewDetails("finalize_dispute_packet", {
    claimantName: "Jordan Patel",
    expectedAmount: 360,
    expectedVersion: 0,
  });
  assert.ok(badReview.refusal);

  // Valid reviewDetails shows readable confirmation summary
  const okReview = AssistantMount.reviewDetails("finalize_dispute_packet", {
    claimantName: "Jordan Patel",
    expectedAmount: 360,
    expectedVersion: st2.version,
  });
  assert.equal(okReview.Company, "FlexFit Club Ltd");
  assert.equal(okReview["Claimed Amount"], "GBP 360.00");

  // Execute irreversible finalize with visitor confirmation
  const fin = (await reg.execute(
    reg.prepare({
      kind: "action",
      action: ref("finalize_dispute_packet"),
      arguments: { claimantName: "Jordan Patel", expectedAmount: 360, expectedVersion: st2.version },
    }),
    async () => true,
    "t3"
  ))[0].result;
  assert.equal(fin.ok, true);
  assert.ok(fin.packetId.startsWith("FPD-"));
  assert.ok(fin.sha256.length >= 16);
});
