export interface DrwaPolicySummary {
    regulated: boolean;
    tokenPolicyVersion?: number;
    globalPause?: boolean;
    strictAuditorMode?: boolean;
    travelRuleRequired?: boolean;
    sanctionsScreeningEnabled?: boolean;
}

export function getDrwaPolicySummary(tokenResponse: any): DrwaPolicySummary | undefined {
    const drwa = tokenResponse?.drwa ?? tokenResponse?.raw?.drwa;
    if (!drwa) {
        return undefined;
    }

    return {
        regulated: Boolean(drwa.regulated ?? drwa.enabled ?? drwa.isDrwa),
        tokenPolicyVersion:
            typeof drwa.tokenPolicyVersion === "number"
                ? drwa.tokenPolicyVersion
                : drwa.tokenPolicyVersion != null
                  ? Number(drwa.tokenPolicyVersion)
                  : undefined,
        globalPause: drwa.globalPause,
        strictAuditorMode: drwa.strictAuditorMode,
        travelRuleRequired: drwa.travelRuleRequired ?? drwa.travel_rule_required,
        sanctionsScreeningEnabled:
            drwa.sanctionsScreeningEnabled ?? drwa.sanctions_screening_enabled,
    };
}

export function isDrwaToken(tokenResponse: any): boolean {
    return Boolean(getDrwaPolicySummary(tokenResponse)?.regulated);
}
