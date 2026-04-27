export interface DrwaPolicySummary {
    regulated: boolean;
    policyId?: string;
    tokenPolicyVersion?: number;
    globalPause?: boolean;
    strictAuditorMode?: boolean;
}

export function getDrwaPolicySummary(tokenResponse: any): DrwaPolicySummary | undefined {
    const drwa = tokenResponse?.drwa ?? tokenResponse?.raw?.drwa;
    if (!drwa) {
        return undefined;
    }

    return {
        regulated: Boolean(drwa.regulated ?? drwa.enabled ?? drwa.isDrwa),
        policyId: drwa.policyId,
        tokenPolicyVersion:
            typeof drwa.tokenPolicyVersion === "number"
                ? drwa.tokenPolicyVersion
                : drwa.tokenPolicyVersion != null
                  ? Number(drwa.tokenPolicyVersion)
                  : undefined,
        globalPause: drwa.globalPause,
        strictAuditorMode: drwa.strictAuditorMode,
    };
}

export function isDrwaToken(tokenResponse: any): boolean {
    return Boolean(getDrwaPolicySummary(tokenResponse)?.regulated);
}
