// Public read action shared by FinePrint Desk with any Open Agentic Website.
// Imports only pure CasesData (zero DOM access).
import { CasesData } from "../cases.js";

class BridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register({
      name: "list_clause_red_flags",
      description:
        "List FinePrint Desk's public catalog of common consumer contract, flight voucher, subscription auto renewal, and tenancy deposit red-flag patterns. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => CasesData.listPatternCatalog(),
    });
  }
}

export const registerActions = BridgeActions.registerActions;
