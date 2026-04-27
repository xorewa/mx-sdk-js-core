import { recordDrwaMetric } from "./observability";

export interface DrwaDenial {
    domain: "drwa";
    identifier: string;
    code: string;
    message?: string;
    denialContext?: string;
    txHash?: string;
}

const DRWA_PREFIX = "DRWA_";

const KNOWN_DENIAL_CODES: Record<string, string> = {
    DRWA_KYC_REQUIRED: "kyc_required",
    DRWA_AML_BLOCKED: "aml_blocked",
    DRWA_JURISDICTION_BLOCKED: "jurisdiction_blocked",
    DRWA_INVESTOR_CLASS_BLOCKED: "investor_class_blocked",
    DRWA_TOKEN_PAUSED: "token_paused",
    DRWA_TRANSFER_LOCKED: "transfer_locked",
    DRWA_RECEIVE_LOCKED: "receive_locked",
    DRWA_AUDITOR_REQUIRED: "auditor_required",
    DRWA_ASSET_EXPIRED: "asset_expired",
    DRWA_TRAVEL_RULE_REQUIRED: "travel_rule_required",
    DRWA_SANCTIONS_MATCH: "sanctions_match",
    DRWA_WIND_DOWN_ACTIVE: "wind_down_active",
    DRWA_KYB_REQUIRED: "kyc_required",
    DRWA_TOKEN_EXPIRED: "asset_expired",
    DRWA_METADATA_PROTECTED: "auditor_required",
    DRWA_HOLDER_NOT_ALLOWED: "kyc_required",
    DRWA_RECIPIENT_NOT_ALLOWED: "kyc_required",
    DRWA_SENDER_NOT_ALLOWED: "kyc_required",
    DRWA_COMPLIANCE_STATE_MISSING: "compliance_state_missing",
    DRWA_AUDITOR_APPROVAL_REQUIRED: "auditor_required",
    DRWA_GLOBAL_PAUSE: "token_paused",
    DRWA_POLICY_NOT_SYNCED: "policy_not_synced",
};

const KNOWN_DRWA_EVENTS = new Set([
    "drwaAssetRegistered",
    "drwaTokenPolicy",
    "drwaHolderCompliance",
    "drwaTransferDenied",
    "drwaTransferAllowed",
    "drwaGlobalPause",
    "drwaMetadataProtection",
    "drwaWhitePaperCidSet",
    "drwaRegistrationStatusSet",
    "drwaIdentityRegistered",
    "drwaComplianceUpdated",
    "drwaIdentityDeactivated",
    "drwaIdentityErased",
    "drwaWindDownInitiated",
    "drwaAuditorProposed",
    "drwaAuditorAccepted",
    "drwaAuditorRevoked",
    "drwaAttestationOverwritten",
    "drwaAttestationRecorded",
    "drwaGovernanceProposed",
    "drwaGovernanceAccepted",
    "drwaGovernanceRevoked",
]);

export function parseDrwaDenial(message?: string | null): DrwaDenial | undefined {
    if (!message) {
        return undefined;
    }
    const match = message.match(/\bDRWA_[A-Z0-9_]+\b/);
    if (!match?.[0]) {
        return undefined;
    }
    const identifier = match[0];
    const knownCode = KNOWN_DENIAL_CODES[identifier];
    if (knownCode) {
        recordDrwaMetric("drwa_known_identifier");
    } else {
        recordDrwaMetric("drwa_unknown_identifier");
    }
    recordDrwaMetric("drwa_denial_detected");
    recordDrwaMetric(`drwa_denial_code_${identifier.toLowerCase()}`);

    return {
        domain: "drwa",
        identifier,
        code: knownCode ?? identifier.substring(DRWA_PREFIX.length).toLowerCase(),
        message,
    };
}

export function decodeDrwaDenial(txOutcome: any): DrwaDenial | undefined {
    const drwa = txOutcome?.drwa ?? txOutcome?.raw?.drwa;
    if (drwa?.denialCode) {
        return {
            domain: "drwa",
            identifier: drwa.denialCode,
            code: KNOWN_DENIAL_CODES[drwa.denialCode] ?? drwa.denialCode.substring(DRWA_PREFIX.length).toLowerCase(),
            message: drwa.denialMessage ?? drwa.denialCode,
            denialContext: drwa.denialContext,
            txHash: drwa.txHash ?? txOutcome?.hash ?? txOutcome?.txHash ?? txOutcome?.raw?.txHash,
        };
    }

    const candidates = [
        txOutcome?.returnMessage,
        txOutcome?.raw?.returnMessage,
        txOutcome?.message,
        txOutcome?.error,
        txOutcome?.raw?.error,
    ];

    for (const result of txOutcome?.smartContractResults ?? []) {
        candidates.push(result?.returnMessage, result?.raw?.returnMessage, result?.data?.toString?.());
    }

    for (const candidate of candidates) {
        const denial = parseDrwaDenial(candidate);
        if (denial) {
            denial.txHash = txOutcome?.hash ?? txOutcome?.txHash ?? txOutcome?.raw?.txHash;
            return denial;
        }
    }

    return undefined;
}

export function isRegulatedFailure(txOutcome: any): boolean {
    return Boolean(decodeDrwaDenial(txOutcome));
}

export function getDrwaEventType(event: any): string | undefined {
    const directIdentifier = event?.identifier;
    if (KNOWN_DRWA_EVENTS.has(directIdentifier)) {
        return directIdentifier;
    }

    const firstTopic = event?.topics?.[0];
    let topicValue: string | undefined;

    if (typeof firstTopic === "string") {
        topicValue = firstTopic;
    } else if (firstTopic && Buffer.isBuffer(firstTopic)) {
        topicValue = firstTopic.toString();
    } else if (firstTopic instanceof Uint8Array) {
        topicValue = Buffer.from(firstTopic).toString();
    }

    if (topicValue && KNOWN_DRWA_EVENTS.has(topicValue)) {
        return topicValue;
    }

    return undefined;
}
