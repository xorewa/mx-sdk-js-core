export interface HolderMirrorRecord {
    holderPolicyVersion: bigint;
    policyVersionEvaluated?: bigint;
    kycStatus: string;
    amlStatus: string;
    investorClass: string;
    jurisdictionCode: string;
    expiryRound: bigint;
    transferLocked: boolean;
    receiveLocked: boolean;
    auditorAuthorized: boolean;
    lockUntilRound: bigint;
    travelRuleAttested: boolean;
    sanctionsCleared: boolean;
    sanctionsScreeningCid: string;
    uboParentEntity: string;
    ownershipPct: number;
}

export interface HolderProfileRecord {
    holderProfileVersion: bigint;
    kycStatus: string;
    amlStatus: string;
    investorClass: string;
    jurisdictionCode: string;
    expiryRound: bigint;
}

export interface HolderAuditorAuthorizationRecord {
    holderAuditorAuthorizationVersion: bigint;
    auditorAuthorized: boolean;
}

export interface AttestationRecord {
    tokenID: string;
    subject: Uint8Array;
    attestationType: string;
    evidenceHash: string;
    approved: boolean;
    attestedRound: bigint;
}

export enum AuthActionKind {
    Nothing = "nothing",
    UpdateCallerAddress = "update_caller_address",
    AddSigner = "add_signer",
    RemoveSigner = "remove_signer",
    ReplaceSigner = "replace_signer",
    ChangeQuorum = "change_quorum",
}

export interface AuthActionRecord {
    kind: AuthActionKind;
    domain?: string;
    newAddress?: Uint8Array;
    newSigner?: Uint8Array;
    signer?: Uint8Array;
    oldSigner?: Uint8Array;
    newQuorum?: bigint;
}

export interface AuthActionProposalRecord {
    createdRound: bigint;
    expiryRound: bigint;
    timelockRounds: bigint;
}

export interface AuthActionApprovalRecord {
    approvals: bigint;
    quorum: bigint;
}

export function decodeHolderMirrorRecord(body: Uint8Array): HolderMirrorRecord {
    if (body[0] === 123) {
        const parsed = JSON.parse(Buffer.from(body).toString("utf8"));
        const record: HolderMirrorRecord = {
            holderPolicyVersion: readJsonBigInt(parsed.holder_policy_version ?? parsed.holderPolicyVersion),
            kycStatus: String(parsed.kyc_status ?? parsed.kycStatus ?? ""),
            amlStatus: String(parsed.aml_status ?? parsed.amlStatus ?? ""),
            investorClass: String(parsed.investor_class ?? parsed.investorClass ?? ""),
            jurisdictionCode: String(parsed.jurisdiction_code ?? parsed.jurisdictionCode ?? ""),
            expiryRound: readJsonBigInt(parsed.expiry_round ?? parsed.expiryRound),
            transferLocked: (parsed.transfer_locked ?? parsed.transferLocked) === true,
            receiveLocked: (parsed.receive_locked ?? parsed.receiveLocked) === true,
            auditorAuthorized: (parsed.auditor_authorized ?? parsed.auditorAuthorized) === true,
            lockUntilRound: readJsonBigInt(parsed.lock_until_round ?? parsed.lockUntilRound),
            travelRuleAttested: (parsed.travel_rule_attested ?? parsed.travelRuleAttested) === true,
            sanctionsCleared: (parsed.sanctions_cleared ?? parsed.sanctionsCleared) === true,
            sanctionsScreeningCid: String(
                parsed.sanctions_screening_cid ?? parsed.sanctionsScreeningCid ?? "",
            ),
            uboParentEntity: String(parsed.ubo_parent_entity ?? parsed.uboParentEntity ?? ""),
            ownershipPct: Number(parsed.ownership_pct ?? parsed.ownershipPct ?? 0),
        };
        const policyVersionEvaluated = parsed.policy_version_evaluated ?? parsed.policyVersionEvaluated;
        if (policyVersionEvaluated !== undefined && policyVersionEvaluated !== null) {
            record.policyVersionEvaluated = readJsonBigInt(policyVersionEvaluated);
        }
        return record;
    }

    const cursor = new RecordCursor(body);
    const record: HolderMirrorRecord = {
        holderPolicyVersion: cursor.readUint64("holderPolicyVersion"),
        kycStatus: cursor.readString("kycStatus"),
        amlStatus: cursor.readString("amlStatus"),
        investorClass: cursor.readString("investorClass"),
        jurisdictionCode: cursor.readString("jurisdictionCode"),
        expiryRound: cursor.readUint64("expiryRound"),
        transferLocked: cursor.readBool("transferLocked"),
        receiveLocked: cursor.readBool("receiveLocked"),
        auditorAuthorized: cursor.readBool("auditorAuthorized"),
        lockUntilRound: 0n,
        travelRuleAttested: false,
        sanctionsCleared: false,
        sanctionsScreeningCid: "",
        uboParentEntity: "",
        ownershipPct: 0,
    };
    if (cursor.remaining() === 8) {
        record.policyVersionEvaluated = cursor.readUint64("policyVersionEvaluated");
    }
    cursor.assertExhausted("holder mirror record");
    return record;
}

function readJsonBigInt(value: unknown): bigint {
    if (value === undefined || value === null) {
        return 0n;
    }
    if (typeof value === "bigint") {
        return value;
    }
    if (typeof value === "number") {
        if (!Number.isInteger(value)) {
            throw new Error(`invalid integer value ${value}`);
        }
        return BigInt(value);
    }
    if (typeof value === "string" && value.length > 0) {
        return BigInt(value);
    }
    return 0n;
}

export function decodeHolderProfileRecord(body: Uint8Array): HolderProfileRecord {
    const cursor = new RecordCursor(body);
    const record = {
        holderProfileVersion: cursor.readUint64("holderProfileVersion"),
        kycStatus: cursor.readString("kycStatus"),
        amlStatus: cursor.readString("amlStatus"),
        investorClass: cursor.readString("investorClass"),
        jurisdictionCode: cursor.readString("jurisdictionCode"),
        expiryRound: cursor.readUint64("expiryRound"),
    };
    cursor.assertExhausted("holder profile record");
    return record;
}

export function decodeHolderAuditorAuthorizationRecord(body: Uint8Array): HolderAuditorAuthorizationRecord {
    const cursor = new RecordCursor(body);
    const record = {
        holderAuditorAuthorizationVersion: cursor.readUint64("holderAuditorAuthorizationVersion"),
        auditorAuthorized: cursor.readBool("auditorAuthorized"),
    };
    cursor.assertExhausted("holder auditor authorization record");
    return record;
}

class RecordCursor {
    private readonly body: Uint8Array;
    private offset = 0;

    constructor(body: Uint8Array) {
        this.body = body;
    }

    readUint64(field: string): bigint {
        this.require(8, field);
        const view = new DataView(this.body.buffer, this.body.byteOffset + this.offset, 8);
        const value = view.getBigUint64(0, false);
        this.offset += 8;
        return value;
    }

    readString(field: string): string {
        this.require(4, `${field} length`);
        const view = new DataView(this.body.buffer, this.body.byteOffset + this.offset, 4);
        const length = view.getUint32(0, false);
        this.offset += 4;
        this.require(length, field);
        const value = Buffer.from(this.body.subarray(this.offset, this.offset + length)).toString("utf8");
        this.offset += length;
        return value;
    }

    readBool(field: string): boolean {
        this.require(1, field);
        const raw = this.body[this.offset++];
        if (raw === 0) {
            return false;
        }
        if (raw === 1) {
            return true;
        }
        throw new Error(`${field}: invalid bool byte ${raw}`);
    }

    assertExhausted(label: string): void {
        const remaining = this.body.length - this.offset;
        if (remaining !== 0) {
            throw new Error(`${label} has ${remaining} trailing bytes`);
        }
    }

    remaining(): number {
        return this.body.length - this.offset;
    }

    private require(size: number, field: string): void {
        const remaining = this.body.length - this.offset;
        if (remaining < size) {
            throw new Error(`${field}: expected ${size} bytes, got ${remaining}`);
        }
    }
}
