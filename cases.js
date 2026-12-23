// Public sample cases and deterministic fine print red-flag patterns.
// Zero DOM dependencies so bridge/bridge-actions.js can import this cleanly.

export class CasesData {
  static RED_FLAG_PATTERNS = [
    {
      id: "forced_voucher",
      label: "Mandatory Voucher Substitution",
      severity: "high",
      regex: /\bvoucher\b|\bcredit only\b|\bno cash refund\b/i,
      explanation:
        "Airlines and sellers often push travel vouchers or store credit even when statutory rules guarantee a cash refund to your original payment method.",
      suggestedCategory: "flight",
    },
    {
      id: "auto_renewal_trap",
      label: "Silent Auto Renewal Lock In",
      severity: "high",
      regex: /\bauto[- ]?renew|\bautomatically renew|\brenews for an additional|\blocked in\b/i,
      explanation:
        "Automatic renewal terms without clear affirmative consent and simple cancellation may be unenforceable under ROSCA, EU Directive 2011/83/EU, or UK Consumer Rights Act Section 62.",
      suggestedCategory: "subscription",
    },
    {
      id: "short_cancel_window",
      label: "Punitive Notice or Cancellation Window",
      severity: "medium",
      regex: /\b60 days'? prior|\b90 days'? written|\bcancel(?:lation)?\s+(?:only\s+)?by\s+post|\bregistered mail\b|\bno refund after\b/i,
      explanation:
        "Hard-to-cancel notice windows (postal mail only, 60 to 90 days ahead) are common friction traps designed to block consumers from exiting recurring billing.",
      suggestedCategory: "subscription",
    },
    {
      id: "unilateral_price_hike",
      label: "Unilateral Price Increase",
      severity: "high",
      regex: /\bprice\s+(?:may|will)\s+increase|\bincrease\s+(?:fees|rates|price)\b|\bat our sole discretion\b|\b45%\b/i,
      explanation:
        "Raising recurring prices mid-term or at renewal without clear advance notice and an easy fee-free exit right raises fairness and disclosure concerns.",
      suggestedCategory: "contract",
    },
    {
      id: "normal_wear_deposit",
      label: "Deposit Kept for Normal Wear or Without Receipts",
      severity: "high",
      regex: /\bnormal wear\b|\bgeneral repaint|\bnon[- ]refundable deposit\b|\bno receipts?\b|\bretain(?:ing)?\s+(?:the\s+)?deposit\b/i,
      explanation:
        "Security deposits generally cannot be withheld for normal wear and tear or without itemized repair receipts within the statutory return window.",
      suggestedCategory: "deposit",
    },
    {
      id: "rights_waiver",
      label: "Blanket Liability or Dispute Waiver",
      severity: "medium",
      regex: /\bwaive all claims\b|\bno dispute\b|\bfinal and binding\b|\bnon[- ]refundable under any circumstances\b/i,
      explanation:
        "Contract boilerplate usually cannot override mandatory statutory consumer or passenger rights.",
      suggestedCategory: "contract",
    },
  ];

  static SAMPLE_CASES = [
    {
      id: "flight_lhr_cdg",
      title: "London to Paris Flight Cancelled 3h Before Takeoff",
      companyName: "AeroLine Airways",
      jurisdiction: "UK",
      category: "flight",
      claimedAmount: 220,
      currency: "GBP",
      distance_km: 344,
      delay_hours: 4,
      notice_days: 0,
      clauseText:
        "Your flight LHR to CDG (approx. 344 km) was cancelled with 0 days notice, causing a 4 hour arrival delay. Customer support offered a credit only travel voucher with no cash refund and states compensation claims are final and binding once accepted.",
    },
    {
      id: "gym_auto_renewal",
      title: "Gym 12 Month Auto Renewal Lock In",
      companyName: "FlexFit Club Ltd",
      jurisdiction: "UK",
      category: "subscription",
      claimedAmount: 360,
      currency: "GBP",
      clauseText:
        "Membership automatically renews for an additional 12 months unless the member gives 60 days' prior written notice by registered mail. Fees are non-refundable under any circumstances and we may increase fees at our sole discretion.",
    },
    {
      id: "apartment_deposit",
      title: "Apartment Security Deposit Withheld",
      companyName: "HarborView Lettings",
      jurisdiction: "US",
      category: "deposit",
      claimedAmount: 1850,
      currency: "USD",
      clauseText:
        "After 28 days since move out, the landlord is retaining the deposit of USD 1,850 citing general repainting and normal wear and tear, with no receipts or itemized invoice provided.",
    },
    {
      id: "saas_price_hike",
      title: "SaaS Surprise 45% Renewal Hike",
      companyName: "CloudStack Billing Inc",
      jurisdiction: "US",
      category: "subscription",
      claimedAmount: 540,
      currency: "USD",
      clauseText:
        "Annual workspace plan auto-renews at a 45% price increase with no explicit opt-in confirmation. Customer agrees to waive all claims and there is no refund after billing posts.",
    },
  ];

  static listPatternCatalog() {
    return {
      ok: true,
      count: CasesData.RED_FLAG_PATTERNS.length,
      patterns: CasesData.RED_FLAG_PATTERNS.map((p) => ({
        id: p.id,
        label: p.label,
        severity: p.severity,
        suggestedCategory: p.suggestedCategory,
        explanation: p.explanation,
      })),
    };
  }

  static analyzeClauses(text) {
    const clean = String(text || "").trim();
    if (!clean) {
      return {
        ok: false,
        field: "clauseText",
        reason: "Provide clause text or load a sample case before analyzing.",
      };
    }

    const flags = [];
    for (const pattern of CasesData.RED_FLAG_PATTERNS) {
      if (pattern.regex.test(clean)) {
        flags.push({
          id: pattern.id,
          label: pattern.label,
          severity: pattern.severity,
          suggestedCategory: pattern.suggestedCategory,
          explanation: pattern.explanation,
        });
      }
    }

    const highCount = flags.filter((f) => f.severity === "high").length;
    const riskLevel = highCount >= 2 ? "HIGH" : flags.length >= 1 ? "MODERATE" : "LOW";
    const summary =
      flags.length === 0
        ? "No common fine print trap phrases matched our deterministic checklist. You can still check statutory rights directly via Rights Atlas."
        : `Detected ${flags.length} potential red flag${flags.length === 1 ? "" : "s"} (${riskLevel} risk). Verify statutory remedies with Rights Atlas before replying.`;

    return {
      ok: true,
      riskLevel,
      flagCount: flags.length,
      flags,
      summary,
    };
  }
}
