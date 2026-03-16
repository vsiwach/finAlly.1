export { detectExcessiveFees } from "./fee-detector";
export { detectUnfavorableRates } from "./rate-detector";
export { detectSuspiciousPatterns } from "./suspicious-detector";
export { detectComplianceFlags } from "./compliance-detector";

import type { Detector } from "../types";
import { detectExcessiveFees } from "./fee-detector";
import { detectUnfavorableRates } from "./rate-detector";
import { detectSuspiciousPatterns } from "./suspicious-detector";
import { detectComplianceFlags } from "./compliance-detector";

export const ALL_DETECTORS: Detector[] = [
  detectExcessiveFees,
  detectUnfavorableRates,
  detectSuspiciousPatterns,
  detectComplianceFlags,
];
