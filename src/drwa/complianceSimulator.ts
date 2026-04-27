export interface ComplianceSimulationPolicy {
    tokenIdentifier?: string;
    regulated: boolean;
    globalPause?: boolean;
    strictAuditorMode?: boolean;
    travelRuleRequired?: boolean;
    sanctionsScreeningEnabled?: boolean;
    windDownInitiated?: boolean;
    allowedInvestorClasses?: string[];
    allowedJurisdictions?: string[];
}

export interface ComplianceSimulationParticipant {
    address?: string;
    kycApproved?: boolean;
    amlApproved?: boolean;
    investorClass?: string;
    jurisdiction?: string;
    auditorAuthorized?: boolean;
    travelRuleAttested?: boolean;
    sanctionsCleared?: boolean;
    transferLocked?: boolean;
    receiveLocked?: boolean;
    lockUntilRound?: bigint | number;
    expiryRound?: bigint | number;
}

export interface ComplianceSimulationInput {
    tokenIdentifier?: string;
    policy?: ComplianceSimulationPolicy;
    sender: ComplianceSimulationParticipant;
    receiver: ComplianceSimulationParticipant;
    currentRound?: bigint | number;
}

export interface ComplianceSimulationResult {
    pass: boolean;
    denials: string[];
}

function asBigInt(value?: bigint | number): bigint {
    if (value == null) {
        return 0n;
    }
    return typeof value === "bigint" ? value : BigInt(value);
}

function includesValue(values: string[] | undefined, value: string | undefined): boolean {
    return Boolean(values?.includes(value ?? ""));
}

export class ComplianceSimulator {
    private readonly policies = new Map<string, ComplianceSimulationPolicy>();

    registerPolicy(policy: ComplianceSimulationPolicy): void {
        if (!policy.tokenIdentifier) {
            return;
        }
        this.policies.set(policy.tokenIdentifier, policy);
    }

    simulate(input: ComplianceSimulationInput): ComplianceSimulationResult {
        const policy = input.policy ?? (input.tokenIdentifier ? this.policies.get(input.tokenIdentifier) : undefined);
        if (!policy?.regulated) {
            return { pass: true, denials: [] };
        }

        if (policy.globalPause) {
            return { pass: false, denials: ["DRWA_TOKEN_PAUSED"] };
        }

        if (policy.windDownInitiated) {
            return { pass: false, denials: ["DRWA_WIND_DOWN_ACTIVE"] };
        }

        const denials: string[] = [];
        const currentRound = asBigInt(input.currentRound);
        const appendIfMissing = (identifier: string, condition: boolean) => {
            if (condition && !denials.includes(identifier)) {
                denials.push(identifier);
            }
        };

        appendIfMissing("DRWA_KYC_REQUIRED", !input.sender.kycApproved || !input.receiver.kycApproved);
        appendIfMissing("DRWA_AML_BLOCKED", !input.sender.amlApproved || !input.receiver.amlApproved);
        appendIfMissing(
            "DRWA_ASSET_EXPIRED",
            (asBigInt(input.sender.expiryRound) > 0n && currentRound >= asBigInt(input.sender.expiryRound)) ||
                (asBigInt(input.receiver.expiryRound) > 0n && currentRound >= asBigInt(input.receiver.expiryRound)),
        );
        appendIfMissing(
            "DRWA_TRANSFER_LOCKED",
            Boolean(input.sender.transferLocked) ||
                (asBigInt(input.sender.lockUntilRound) > 0n && currentRound < asBigInt(input.sender.lockUntilRound)),
        );
        appendIfMissing("DRWA_RECEIVE_LOCKED", Boolean(input.receiver.receiveLocked));
        appendIfMissing(
            "DRWA_AUDITOR_REQUIRED",
            Boolean(policy.strictAuditorMode) &&
                (!input.sender.auditorAuthorized || !input.receiver.auditorAuthorized),
        );
        appendIfMissing(
            "DRWA_TRAVEL_RULE_REQUIRED",
            Boolean(policy.travelRuleRequired) &&
                (!input.sender.travelRuleAttested || !input.receiver.travelRuleAttested),
        );
        appendIfMissing(
            "DRWA_SANCTIONS_MATCH",
            Boolean(policy.sanctionsScreeningEnabled) &&
                (!input.sender.sanctionsCleared || !input.receiver.sanctionsCleared),
        );
        appendIfMissing(
            "DRWA_INVESTOR_CLASS_BLOCKED",
            Boolean(policy.allowedInvestorClasses?.length) &&
                (!includesValue(policy.allowedInvestorClasses, input.sender.investorClass) ||
                    !includesValue(policy.allowedInvestorClasses, input.receiver.investorClass)),
        );
        appendIfMissing(
            "DRWA_JURISDICTION_BLOCKED",
            Boolean(policy.allowedJurisdictions?.length) &&
                (!includesValue(policy.allowedJurisdictions, input.sender.jurisdiction) ||
                    !includesValue(policy.allowedJurisdictions, input.receiver.jurisdiction)),
        );

        return {
            pass: denials.length === 0,
            denials,
        };
    }
}
