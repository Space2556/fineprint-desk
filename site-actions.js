// Registers FinePrint Desk actions with the Open Agentic Web browser runtime.
import { CasesData } from "./cases.js";
import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "list_clause_red_flags",
      description:
        "List FinePrint Desk's public catalog of common consumer contract, flight voucher, subscription auto renewal, and tenancy deposit red-flag patterns.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => CasesData.listPatternCatalog(),
    });

    actions.register({
      name: "get_workspace_state",
      description:
        "Read the current FinePrint Desk workspace: sample cases, pasted clause text, detected red flags, draft dispute notice, state version number, locked packet receipt, and Rights Atlas partner URL. Always call this before answering about the workspace or finalizing a packet.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.getState(),
    });

    actions.register({
      name: "load_sample_case",
      description:
        "Load one of the built-in sample dispute cases into the visible FinePrint Desk workspace and analyze its red flags. Returns updated state and version.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["caseId"],
        properties: {
          caseId: {
            type: "string",
            enum: App.page.caseIds(),
            description: "Sample case ID from website_get_workspace_state.",
          },
        },
      },
      execute: (args) => App.page.loadCase(args.caseId),
    });

    actions.register({
      name: "analyze_clause_text",
      description:
        "Save and deterministically scan custom contract, booking, or cancellation clause text for common fine print red flags. Returns updated workspace state and version.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["text"],
        properties: {
          text: {
            type: "string",
            minLength: 10,
            maxLength: 8000,
            description: "The clause or notice text pasted by the visitor.",
          },
        },
      },
      execute: (args) => App.page.analyzeClauseText(args.text),
    });

    actions.register({
      name: "draft_dispute_notice",
      description:
        "Update the formal dispute notice draft fields (claimantName, companyName, jurisdiction, category, amount, currency, citations, remedy). Cite statutory rules returned by Rights Atlas. Returns updated workspace state and version.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          claimantName: { type: "string", maxLength: 80 },
          companyName: { type: "string", maxLength: 120 },
          jurisdiction: { type: "string", maxLength: 16 },
          category: { type: "string", maxLength: 24 },
          amount: { type: "number", minimum: 0, maximum: 1000000 },
          currency: { type: "string", maxLength: 8 },
          citations: { type: "string", maxLength: 800 },
          remedy: { type: "string", maxLength: 500 },
        },
      },
      execute: (args) => App.page.draftNotice(args),
    });

    actions.register({
      name: "finalize_dispute_packet",
      description:
        "Lock the formal dispute packet with a unique packet ID, timestamp, and SHA-256 verification digest. Irreversible: cannot be edited afterward. In this turn, call website_get_workspace_state first to obtain exact expectedVersion and expectedAmount. The browser shows a confirmation dialog before running.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["claimantName", "expectedAmount", "expectedVersion"],
        properties: {
          claimantName: {
            type: "string",
            minLength: 1,
            maxLength: 80,
            description: "Full name of the consumer filing the dispute notice.",
          },
          expectedAmount: {
            type: "number",
            minimum: 0,
            maximum: 1000000,
            description: "Exact claim amount from the current draft notice.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description: "Exact version returned by website_get_workspace_state in this turn.",
          },
        },
      },
      execute: (args) => App.page.finalizeDisputePacket(args),
    });
  }
}

export const registerActions = SiteActions.registerActions;
