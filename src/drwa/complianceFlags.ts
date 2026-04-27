import { getDrwaPolicySummary } from "./policyDecoder";

export interface DrwaComplianceFlags {
    regulated: boolean;
    globalPause: boolean;
    strictAuditorMode: boolean;
    hasPolicyVersion: boolean;
}

export function getDrwaComplianceFlags(tokenResponse: any): DrwaComplianceFlags {
    const summary = getDrwaPolicySummary(tokenResponse);

    return {
        regulated: Boolean(summary?.regulated),
        globalPause: Boolean(summary?.globalPause),
        strictAuditorMode: Boolean(summary?.strictAuditorMode),
        hasPolicyVersion: summary?.tokenPolicyVersion != null,
    };
}
