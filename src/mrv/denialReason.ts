export interface MrvDenial {
    domain: "mrv";
    identifier: string;
    code: string;
    message?: string;
    denialContext?: string;
    txHash?: string;
}

const KNOWN_MRV_DENIAL_CODES: Record<string, string> = {
    GSOC_BUNDLE_HASH_MISMATCH: "gsoc_bundle_hash_mismatch",
    GSOC_BUNDLE_NOT_REGISTERED: "gsoc_bundle_not_registered",
    GSOC_VERIFIER_NOT_APPROVED: "gsoc_verifier_not_approved",
    DNA_PROJECT_REF_REQUIRED: "dna_project_ref_required",
    ITMO_SERIAL_REQUIRED: "itmo_serial_required",
    SERIAL_RESERVATION_FAILED: "serial_reservation_failed",
    SERIAL_NOT_RESERVED: "serial_not_reserved",
    DUPLICATE_SERIAL: "duplicate_serial",
    SERIAL_ALREADY_RETIRED: "serial_already_retired",
    DEVICE_NOT_REGISTERED: "device_not_registered",
    INVALID_DEVICE_SIGNATURE: "invalid_device_signature",
    ORACLE_NOT_AUTHORIZED: "oracle_not_authorized",
};

const MRV_DENIAL_PATTERN = new RegExp(`\\b(?:${Object.keys(KNOWN_MRV_DENIAL_CODES).join("|")})\\b`);

export function parseMrvDenial(message?: string | null): MrvDenial | undefined {
    if (!message) {
        return undefined;
    }

    const match = message.match(MRV_DENIAL_PATTERN);
    if (!match?.[0]) {
        return undefined;
    }

    const identifier = match[0];
    return {
        domain: "mrv",
        identifier,
        code: KNOWN_MRV_DENIAL_CODES[identifier],
        message,
    };
}

export function decodeMrvDenial(txOutcome: any): MrvDenial | undefined {
    const mrv = txOutcome?.mrv ?? txOutcome?.raw?.mrv;
    if (mrv?.denialCode && KNOWN_MRV_DENIAL_CODES[mrv.denialCode]) {
        return {
            domain: "mrv",
            identifier: mrv.denialCode,
            code: KNOWN_MRV_DENIAL_CODES[mrv.denialCode],
            message: mrv.denialMessage ?? mrv.denialCode,
            denialContext: mrv.denialContext,
            txHash: mrv.txHash ?? txOutcome?.hash ?? txOutcome?.txHash ?? txOutcome?.raw?.txHash,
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
        const denial = parseMrvDenial(candidate);
        if (denial) {
            denial.txHash = txOutcome?.hash ?? txOutcome?.txHash ?? txOutcome?.raw?.txHash;
            return denial;
        }
    }

    return undefined;
}

export function isMrvFailure(txOutcome: any): boolean {
    return Boolean(decodeMrvDenial(txOutcome));
}
