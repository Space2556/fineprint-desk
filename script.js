// FinePrint Desk page script.
// Exports App.page so manual UI controls and site-actions.js share identical rules and state.
import { CasesData } from "./cases.js";

function simpleDigestFallback(text) {
  let h1 = 0xdeadbeef ^ text.length;
  let h2 = 0x41c6ce57 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return (
    (h1 >>> 0).toString(16).padStart(8, "0") +
    (h2 >>> 0).toString(16).padStart(8, "0")
  );
}

async function computeSha256Hex(text) {
  try {
    if (globalThis.crypto?.subtle) {
      const buf = await globalThis.crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(text)
      );
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
  } catch {
    // fallback in restricted test contexts
  }
  return simpleDigestFallback(text);
}

function buildLetterText(notice, clauseText, flags) {
  const today = new Date().toISOString().slice(0, 10);
  const flagLines = flags.length
    ? flags.map((f) => `* ${f.label}: ${f.explanation}`).join("\n")
    : "* Standard statutory review requested.";
  return [
    `FORMAL CONSUMER DISPUTE NOTICE`,
    `Date: ${today}`,
    `To: ${notice.companyName || "[Company Name]"}`,
    `From: ${notice.claimantName || "[Your Name]"}`,
    `Jurisdiction / Category: ${notice.jurisdiction} (${notice.category})`,
    `Claimed Amount: ${notice.currency} ${Number(notice.amount || 0).toFixed(2)}`,
    ``,
    `1. Summary of Dispute`,
    clauseText || "No clause summary entered yet.",
    ``,
    `2. Identified Fine Print Concerns`,
    flagLines,
    ``,
    `3. Statutory Basis`,
    notice.citations || "Verify exact statutory citation via Rights Atlas before sending.",
    ``,
    `4. Remedy Requested`,
    notice.remedy || `Full refund or statutory compensation of ${notice.currency} ${Number(notice.amount || 0).toFixed(2)} to my original payment method within 14 days.`,
    ``,
    `Prepared with FinePrint Desk (general statutory information, not legal representation).`,
  ].join("\n");
}

export class App {
  static RIGHTS_ATLAS_HOME = "https://rights-atlas-oaw.vercel.app/";

  static state = {
    version: 0,
    activeCaseId: "flight_lhr_cdg",
    clauseText: CasesData.SAMPLE_CASES[0].clauseText,
    analysis: CasesData.analyzeClauses(CasesData.SAMPLE_CASES[0].clauseText),
    notice: {
      claimantName: "",
      companyName: CasesData.SAMPLE_CASES[0].companyName,
      jurisdiction: CasesData.SAMPLE_CASES[0].jurisdiction,
      category: CasesData.SAMPLE_CASES[0].category,
      amount: CasesData.SAMPLE_CASES[0].claimedAmount,
      currency: CasesData.SAMPLE_CASES[0].currency,
      citations: "",
      remedy: "",
    },
    packet: null,
  };

  static page = {
    caseIds() {
      return CasesData.SAMPLE_CASES.map((c) => c.id);
    },

    getState() {
      const s = App.state;
      return {
        ok: true,
        version: s.version,
        activeCaseId: s.activeCaseId,
        sampleCases: CasesData.SAMPLE_CASES.map((c) => ({
          id: c.id,
          title: c.title,
          jurisdiction: c.jurisdiction,
          category: c.category,
          claimedAmount: c.claimedAmount,
          currency: c.currency,
        })),
        clauseText: s.clauseText,
        analysis: s.analysis,
        notice: {
          ...s.notice,
          letterPreview: buildLetterText(s.notice, s.clauseText, s.analysis?.flags || []),
        },
        packet: s.packet,
        partnerReference: {
          name: "Rights Atlas",
          url: App.RIGHTS_ATLAS_HOME,
        },
      };
    },

    loadCase(caseId) {
      if (App.state.packet) {
        return {
          ok: false,
          reason: "A formal dispute packet is already locked in this workspace. Reload the page to start a new dispute.",
        };
      }
      const found = CasesData.SAMPLE_CASES.find((c) => c.id === caseId);
      if (!found) {
        return {
          ok: false,
          field: "caseId",
          reason: `Unknown sample case "${caseId}".`,
        };
      }
      App.state.activeCaseId = found.id;
      App.state.clauseText = found.clauseText;
      App.state.analysis = CasesData.analyzeClauses(found.clauseText);
      App.state.notice = {
        ...App.state.notice,
        companyName: found.companyName,
        jurisdiction: found.jurisdiction,
        category: found.category,
        amount: found.claimedAmount,
        currency: found.currency,
        citations: "",
        remedy: `Cash refund or statutory compensation of ${found.currency} ${found.claimedAmount.toFixed(2)} to my original payment method.`,
      };
      App.state.version += 1;
      App.render();
      return App.page.getState();
    },

    analyzeClauseText(text) {
      if (App.state.packet) {
        return {
          ok: false,
          reason: "Cannot edit clauses after the dispute packet is locked.",
        };
      }
      const res = CasesData.analyzeClauses(text);
      if (!res.ok) return res;
      App.state.activeCaseId = "custom";
      App.state.clauseText = String(text).trim();
      App.state.analysis = res;
      App.state.version += 1;
      App.render();
      return App.page.getState();
    },

    draftNotice(args = {}) {
      if (App.state.packet) {
        return {
          ok: false,
          reason: "Cannot edit the draft notice after the dispute packet is locked.",
        };
      }
      const next = { ...App.state.notice };
      if (args.claimantName !== undefined) next.claimantName = String(args.claimantName).trim().slice(0, 80);
      if (args.companyName !== undefined) next.companyName = String(args.companyName).trim().slice(0, 120);
      if (args.jurisdiction !== undefined) next.jurisdiction = String(args.jurisdiction).trim().toUpperCase().slice(0, 16);
      if (args.category !== undefined) next.category = String(args.category).trim().toLowerCase().slice(0, 24);
      if (args.currency !== undefined) next.currency = String(args.currency).trim().toUpperCase().slice(0, 8);
      if (args.citations !== undefined) next.citations = String(args.citations).trim().slice(0, 800);
      if (args.remedy !== undefined) next.remedy = String(args.remedy).trim().slice(0, 500);
      if (args.amount !== undefined) {
        const num = Number(args.amount);
        if (!Number.isFinite(num) || num < 0 || num > 1000000) {
          return { ok: false, field: "amount", reason: "Claim amount must be a valid number between 0 and 1,000,000." };
        }
        next.amount = Math.round(num * 100) / 100;
      }

      App.state.notice = next;
      App.state.version += 1;
      App.render();
      return App.page.getState();
    },

    checkFinalizePacket(args = {}) {
      const s = App.state;
      if (s.packet) {
        return {
          ok: false,
          reason: `Dispute packet ${s.packet.packetId} is already locked and cannot be modified.`,
        };
      }
      if (args.expectedVersion !== s.version) {
        return {
          ok: false,
          field: "expectedVersion",
          reason: `Workspace state changed (expected version ${args.expectedVersion}, current is ${s.version}). Read the latest workspace state and try again.`,
        };
      }
      const company = s.notice.companyName.trim();
      const claimant = String(args.claimantName || s.notice.claimantName || "").trim();
      if (!company) {
        return { ok: false, field: "companyName", reason: "Company name is required before locking the dispute packet." };
      }
      if (!claimant) {
        return { ok: false, field: "claimantName", reason: "Claimant name is required before locking the dispute packet." };
      }
      const expectedAmt = Number(args.expectedAmount);
      const currentAmt = Number(s.notice.amount);
      if (!Number.isFinite(expectedAmt) || Math.abs(expectedAmt - currentAmt) > 0.01) {
        return {
          ok: false,
          field: "expectedAmount",
          reason: `Claim amount changed (expected ${expectedAmt}, draft has ${currentAmt}). Review and confirm the exact amount.`,
        };
      }
      return {
        ok: true,
        claimantName: claimant,
        companyName: company,
        jurisdiction: s.notice.jurisdiction,
        amountFormatted: `${s.notice.currency} ${currentAmt.toFixed(2)}`,
        citations: s.notice.citations || "No statute cited yet (verify with Rights Atlas)",
        flagCount: s.analysis?.flagCount || 0,
      };
    },

    async finalizeDisputePacket(args = {}) {
      const check = App.page.checkFinalizePacket(args);
      if (!check.ok) return check;

      App.state.notice.claimantName = check.claimantName;
      const letter = buildLetterText(App.state.notice, App.state.clauseText, App.state.analysis?.flags || []);
      const timestamp = new Date().toISOString();
      const packetId = `FPD-${Date.now().toString(36).toUpperCase()}`;
      const sha256 = await computeSha256Hex(`${packetId}\n${timestamp}\n${letter}`);

      App.state.packet = {
        packetId,
        timestamp,
        sha256,
        claimantName: check.claimantName,
        companyName: check.companyName,
        amountFormatted: check.amountFormatted,
        jurisdiction: check.jurisdiction,
        letter,
      };
      App.state.version += 1;
      App.render();
      return {
        ok: true,
        packetId,
        timestamp,
        sha256,
        companyName: check.companyName,
        amountFormatted: check.amountFormatted,
        version: App.state.version,
      };
    },
  };

  static init() {
    if (typeof document === "undefined") return;

    const caseList = document.querySelector("#sample-cases");
    if (caseList) {
      caseList.innerHTML = "";
      for (const c of CasesData.SAMPLE_CASES) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "case-btn";
        btn.dataset.caseId = c.id;
        btn.innerHTML = `<strong>${c.title}</strong><span>${c.jurisdiction} | ${c.currency} ${c.claimedAmount}</span>`;
        btn.addEventListener("click", () => {
          App.page.loadCase(c.id);
        });
        caseList.append(btn);
      }
    }

    document.querySelector("#analyze-btn")?.addEventListener("click", () => {
      const text = document.querySelector("#clause-input")?.value || "";
      App.page.analyzeClauseText(text);
    });

    document.querySelector("#notice-form")?.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const res = App.page.draftNotice({
        claimantName: document.querySelector("#n-claimant")?.value || "",
        companyName: document.querySelector("#n-company")?.value || "",
        jurisdiction: document.querySelector("#n-jur")?.value || "UK",
        category: document.querySelector("#n-cat")?.value || "flight",
        amount: Number(document.querySelector("#n-amount")?.value || 0),
        currency: document.querySelector("#n-cur")?.value || "GBP",
        citations: document.querySelector("#n-citations")?.value || "",
        remedy: document.querySelector("#n-remedy")?.value || "",
      });
      if (!res.ok) {
        const st = document.querySelector("#packet-status");
        if (st) st.textContent = res.reason;
      }
    });

    document.querySelector("#download-btn")?.addEventListener("click", () => {
      const content = App.state.packet
        ? `${App.state.packet.letter}\n\nPacket ID: ${App.state.packet.packetId}\nTimestamp: ${App.state.packet.timestamp}\nSHA-256: ${App.state.packet.sha256}\n`
        : buildLetterText(App.state.notice, App.state.clauseText, App.state.analysis?.flags || []);
      const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${App.state.packet?.packetId || "fineprint-draft-notice"}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    });

    document.querySelector("#finalize-btn")?.addEventListener("click", async () => {
      const claimant = document.querySelector("#n-claimant")?.value?.trim() || App.state.notice.claimantName;
      App.page.draftNotice({ claimantName: claimant });
      const res = await App.page.finalizeDisputePacket({
        claimantName: claimant,
        expectedAmount: Number(App.state.notice.amount),
        expectedVersion: App.state.version,
      });
      if (!res.ok) {
        const st = document.querySelector("#packet-status");
        if (st) st.textContent = res.reason;
      }
    });

    App.render();
  }

  static render() {
    if (typeof document === "undefined") return;
    const s = App.state;

    document.querySelectorAll(".case-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.caseId === s.activeCaseId);
    });

    const clauseInput = document.querySelector("#clause-input");
    if (clauseInput && clauseInput.value !== s.clauseText) {
      clauseInput.value = s.clauseText;
    }

    const flagsBox = document.querySelector("#red-flags-list");
    if (flagsBox) {
      flagsBox.innerHTML = "";
      const riskEl = document.querySelector("#risk-badge");
      if (riskEl) {
        riskEl.textContent = `Risk: ${s.analysis?.riskLevel || "LOW"} (${s.analysis?.flagCount || 0} flags)`;
        riskEl.className = `risk-badge risk-${(s.analysis?.riskLevel || "low").toLowerCase()}`;
      }
      for (const f of s.analysis?.flags || []) {
        const card = document.createElement("div");
        card.className = `flag-card sev-${f.severity}`;
        const t = document.createElement("strong");
        t.textContent = `${f.label} (${f.severity.toUpperCase()})`;
        const p = document.createElement("p");
        p.textContent = f.explanation;
        card.append(t, p);
        flagsBox.append(card);
      }
      if ((s.analysis?.flags || []).length === 0) {
        const p = document.createElement("p");
        p.className = "muted";
        p.textContent = s.analysis?.summary || "No red flags detected.";
        flagsBox.append(p);
      }
    }

    const setVal = (sel, val) => {
      const el = document.querySelector(sel);
      if (el) el.value = val ?? "";
    };
    setVal("#n-claimant", s.notice.claimantName);
    setVal("#n-company", s.notice.companyName);
    setVal("#n-jur", s.notice.jurisdiction);
    setVal("#n-cat", s.notice.category);
    setVal("#n-amount", s.notice.amount);
    setVal("#n-cur", s.notice.currency);
    setVal("#n-citations", s.notice.citations);
    setVal("#n-remedy", s.notice.remedy);

    const preview = document.querySelector("#letter-preview");
    if (preview) {
      preview.textContent = s.packet
        ? s.packet.letter
        : buildLetterText(s.notice, s.clauseText, s.analysis?.flags || []);
    }

    const verEl = document.querySelector("#workspace-version");
    if (verEl) verEl.textContent = `Draft v${s.version}`;

    const lockedBox = document.querySelector("#packet-locked");
    const statusEl = document.querySelector("#packet-status");
    const finalizeBtn = document.querySelector("#finalize-btn");
    if (s.packet) {
      if (lockedBox) {
        lockedBox.hidden = false;
        lockedBox.innerHTML = "";
        const h = document.createElement("h3");
        h.textContent = `Formal Dispute Packet Locked: ${s.packet.packetId}`;
        const m = document.createElement("p");
        m.textContent = `${s.packet.companyName} | ${s.packet.amountFormatted} | Locked ${s.packet.timestamp}`;
        const d = document.createElement("code");
        d.textContent = `SHA-256: ${s.packet.sha256}`;
        lockedBox.append(h, m, d);
      }
      if (statusEl) statusEl.textContent = `Packet ${s.packet.packetId} finalized.`;
      if (finalizeBtn) finalizeBtn.disabled = true;
    } else {
      if (lockedBox) lockedBox.hidden = true;
      if (finalizeBtn) finalizeBtn.disabled = false;
    }
  }
}

if (typeof document !== "undefined") {
  App.init();
}
