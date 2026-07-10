import { Address } from "../core/address";
import { ARGUMENTS_SEPARATOR } from "../core/constants";
import { byteArrayToHex, numberToPaddedHex, utf8ToHex } from "../core/utils.codec";
const createKeccakHash = require("keccak");

export const SyncCallerDomain = {
    PolicyRegistry: "policy_registry",
    AssetManager: "asset_manager",
    IdentityRegistry: "identity_registry",
    Attestation: "attestation",
    RecoveryAdmin: "recovery_admin",
    AuthAdmin: "auth_admin",
} as const;

export const SyncOperationType = {
    TokenPolicy: "token_policy",
    AssetRecord: "asset_record",
    HolderMirror: "holder_mirror",
    HolderProfile: "holder_profile",
    HolderAuditorAuthorization: "holder_auditor_authorization",
    HolderMirrorDelete: "holder_mirror_delete",
    AuthorizedCallerUpdate: "authorized_caller_update",
} as const;

export type SyncCallerDomainValue = (typeof SyncCallerDomain)[keyof typeof SyncCallerDomain];
export type SyncOperationTypeValue = (typeof SyncOperationType)[keyof typeof SyncOperationType];

export interface DrwaSyncOperation {
    operationType: SyncOperationTypeValue;
    tokenID: string;
    holder?: Uint8Array;
    version: bigint | number;
    body: Uint8Array;
}

const SYNC_ENVELOPE_SCHEMA_VERSION = 1;

export function newTokenPolicySyncOperation(
    tokenID: string,
    version: bigint | number,
    body: Uint8Array,
): DrwaSyncOperation {
    return { operationType: SyncOperationType.TokenPolicy, tokenID, version, body };
}

export function newAssetRecordSyncOperation(
    tokenID: string,
    version: bigint | number,
    body: Uint8Array,
): DrwaSyncOperation {
    return { operationType: SyncOperationType.AssetRecord, tokenID, version, body };
}

export function newHolderMirrorSyncOperation(
    tokenID: string,
    holder: Uint8Array,
    version: bigint | number,
    body: Uint8Array,
): DrwaSyncOperation {
    return { operationType: SyncOperationType.HolderMirror, tokenID, holder, version, body };
}

export function newHolderProfileSyncOperation(
    holder: Uint8Array,
    version: bigint | number,
    body: Uint8Array,
): DrwaSyncOperation {
    return { operationType: SyncOperationType.HolderProfile, tokenID: "", holder, version, body };
}

export function newHolderAuditorAuthorizationSyncOperation(
    tokenID: string,
    holder: Uint8Array,
    version: bigint | number,
    body: Uint8Array,
): DrwaSyncOperation {
    return {
        operationType: SyncOperationType.HolderAuditorAuthorization,
        tokenID,
        holder,
        version,
        body,
    };
}

export function newAuthorizedCallerUpdateSyncOperation(
    domain: string,
    version: bigint | number,
    body: Uint8Array,
): DrwaSyncOperation {
    return {
        operationType: SyncOperationType.AuthorizedCallerUpdate,
        tokenID: domain,
        version,
        body,
    };
}

function joinDataParts(parts: string[]): string {
    return parts.join(ARGUMENTS_SEPARATOR);
}

function stringArg(value: string): string {
    return utf8ToHex(value);
}

function addressArg(value: Address): string {
    return byteArrayToHex(value.getPublicKey());
}

function bytes32Arg(value: Uint8Array, name: string): string {
    if (value.length !== 32) {
        throw new Error(`${name} must be 32 bytes`);
    }

    return byteArrayToHex(value);
}

function boolArg(value: boolean): string {
    return value ? "01" : "00";
}

function bigIntArg(value: bigint | number): string {
    return numberToPaddedHex(value);
}

function uint32Bytes(value: number): Buffer {
    const buffer = Buffer.alloc(4);
    buffer.writeUInt32BE(value, 0);
    return buffer;
}

function uint64Bytes(value: bigint | number): Buffer {
    const buffer = Buffer.alloc(8);
    buffer.writeBigUInt64BE(BigInt(value), 0);
    return buffer;
}

function callerTag(callerDomain: SyncCallerDomainValue): number {
    switch (callerDomain) {
        case SyncCallerDomain.PolicyRegistry:
            return 0;
        case SyncCallerDomain.AssetManager:
            return 1;
        case SyncCallerDomain.IdentityRegistry:
            return 2;
        case SyncCallerDomain.Attestation:
            return 3;
        case SyncCallerDomain.RecoveryAdmin:
            return 4;
        case SyncCallerDomain.AuthAdmin:
            return 5;
    }
}

function operationTag(operationType: SyncOperationTypeValue): number {
    switch (operationType) {
        case SyncOperationType.TokenPolicy:
            return 0;
        case SyncOperationType.AssetRecord:
            return 1;
        case SyncOperationType.HolderMirror:
            return 2;
        case SyncOperationType.HolderProfile:
            return 3;
        case SyncOperationType.HolderAuditorAuthorization:
            return 4;
        case SyncOperationType.HolderMirrorDelete:
            return 5;
        case SyncOperationType.AuthorizedCallerUpdate:
            return 6;
    }
}

function serializedHolder(operation: DrwaSyncOperation): Uint8Array {
    if (
        operation.operationType === SyncOperationType.TokenPolicy ||
        operation.operationType === SyncOperationType.AssetRecord ||
        operation.operationType === SyncOperationType.AuthorizedCallerUpdate
    ) {
        return new Uint8Array(32);
    }

    return operation.holder ?? new Uint8Array();
}

function pushLengthPrefixed(parts: Buffer[], value: Uint8Array): void {
    parts.push(uint32Bytes(value.length));
    parts.push(Buffer.from(value));
}

function listBytesArg(values: string[]): string {
    const parts: Buffer[] = [uint32Bytes(values.length)];

    for (const value of values) {
        pushLengthPrefixed(parts, Buffer.from(value, "utf8"));
    }

    return Buffer.concat(parts).toString("hex");
}

export function buildRegisterAssetData(
	tokenID: string,
	carrierType: string,
	assetClass: string,
): string {
    return joinDataParts([
        "registerAsset",
        stringArg(tokenID),
        stringArg(carrierType),
        stringArg(assetClass),
	]);
}

export function buildSetPolicyRegistryAddressData(policyRegistry: Address): string {
	return joinDataParts(["setPolicyRegistryAddress", addressArg(policyRegistry)]);
}

export function buildSetTokenPolicyData(
	tokenID: string,
	drwaEnabled: boolean,
    globalPause: boolean,
    strictAuditorMode: boolean,
    metadataProtectionEnabled: boolean,
    allowedInvestorClasses: string[],
    allowedJurisdictions: string[],
    travelRuleRequired = false,
    sanctionsScreeningEnabled = false,
): string {
    return joinDataParts([
        "setTokenPolicy",
        stringArg(tokenID),
        boolArg(drwaEnabled),
        boolArg(globalPause),
        boolArg(strictAuditorMode),
        boolArg(metadataProtectionEnabled),
        listBytesArg(allowedInvestorClasses),
        listBytesArg(allowedJurisdictions),
        boolArg(travelRuleRequired),
        boolArg(sanctionsScreeningEnabled),
    ]);
}

export function buildSyncEnvelopePayload(
    callerDomain: SyncCallerDomainValue,
    operations: DrwaSyncOperation[],
): Buffer {
    const schemaVersion = Buffer.alloc(2);
    schemaVersion.writeUInt16BE(SYNC_ENVELOPE_SCHEMA_VERSION, 0);
    const parts: Buffer[] = [schemaVersion, Buffer.from([callerTag(callerDomain)])];

    for (const operation of operations) {
        parts.push(Buffer.from([operationTag(operation.operationType)]));
        pushLengthPrefixed(parts, Buffer.from(operation.tokenID, "utf8"));
        pushLengthPrefixed(parts, serializedHolder(operation));
        parts.push(uint64Bytes(operation.version));
        pushLengthPrefixed(parts, operation.body);
    }

    return Buffer.concat(parts);
}

export function buildSyncHookPayload(
    callerDomain: SyncCallerDomainValue,
    operations: DrwaSyncOperation[],
): Buffer {
    const canonical = buildSyncEnvelopePayload(callerDomain, operations);
    const hash = createKeccakHash("keccak256").update(canonical).digest();
    return Buffer.concat([hash, canonical]);
}

export function buildSyncHolderComplianceData(
    tokenID: string,
    holder: Address,
    kycStatus: string,
    amlStatus: string,
    investorClass: string,
    jurisdictionCode: string,
    expiryRound: bigint | number,
    transferLocked: boolean,
    receiveLocked: boolean,
    auditorAuthorized: boolean,
    lockUntilRound: bigint | number = 0,
    travelRuleAttested = false,
    sanctionsCleared = false,
    sanctionsScreeningCid = "",
    uboParentEntity = "",
    ownershipPct = 0,
): string {
    return joinDataParts([
        "syncHolderCompliance",
        stringArg(tokenID),
        addressArg(holder),
        stringArg(kycStatus),
        stringArg(amlStatus),
        stringArg(investorClass),
        stringArg(jurisdictionCode),
        bigIntArg(expiryRound),
        boolArg(transferLocked),
        boolArg(receiveLocked),
        boolArg(auditorAuthorized),
        bigIntArg(lockUntilRound),
        boolArg(travelRuleAttested),
        boolArg(sanctionsCleared),
        stringArg(sanctionsScreeningCid),
        stringArg(uboParentEntity),
        bigIntArg(ownershipPct),
    ]);
}

export function buildRegisterIdentityData(
    subject: Address,
    legalName: string,
    jurisdictionCode: string,
    registrationNumber: string,
    entityType: string,
): string {
    return joinDataParts([
        "registerIdentity",
        addressArg(subject),
        stringArg(legalName),
        stringArg(jurisdictionCode),
        stringArg(registrationNumber),
        stringArg(entityType),
    ]);
}

export function buildRegisterIdentityCommitmentData(
    subject: Address,
    identityRefHash: Uint8Array,
    jurisdictionCode: string,
    entityType: string,
): string {
    return joinDataParts([
        "registerIdentityCommitment",
        addressArg(subject),
        bytes32Arg(identityRefHash, "identityRefHash"),
        stringArg(jurisdictionCode),
        stringArg(entityType),
    ]);
}

export function buildUpdateComplianceStatusData(
    subject: Address,
    kycStatus: string,
    amlStatus: string,
    investorClass: string,
    expiryRound: bigint | number,
): string {
    return joinDataParts([
        "updateComplianceStatus",
        addressArg(subject),
        stringArg(kycStatus),
        stringArg(amlStatus),
        stringArg(investorClass),
        bigIntArg(expiryRound),
    ]);
}

export function buildRecordAttestationData(
    tokenID: string,
    subject: Address,
    attestationType: string,
    evidenceHash: string,
    approved: boolean,
): string {
    return joinDataParts([
        "recordAttestation",
        stringArg(tokenID),
        addressArg(subject),
        stringArg(attestationType),
        stringArg(evidenceHash),
        boolArg(approved),
    ]);
}

export function buildRevokeAttestationData(tokenID: string, subject: Address): string {
    return joinDataParts(["revokeAttestation", stringArg(tokenID), addressArg(subject)]);
}

export function buildSetAuditorData(auditor: Address): string {
    return joinDataParts(["setAuditor", addressArg(auditor)]);
}

export function buildAcceptAuditorData(): string {
    return joinDataParts(["acceptAuditor"]);
}

export function buildRevokeAuditorData(): string {
    return joinDataParts(["revokeAuditor"]);
}

export function buildInitiateWindDownData(tokenID: string): string {
    return joinDataParts(["initiateWindDown", stringArg(tokenID)]);
}

export function buildAttachAssetLegalCustodyPackData(
    tokenID: string,
    legalPackHash: Uint8Array,
    custodyAttestationHash: Uint8Array,
    insuranceRefHash: Uint8Array,
    valuationAuthority: Address,
    redemptionTermsHash: Uint8Array,
    assetStateProofHash: Uint8Array,
): string {
    return joinDataParts([
        "attachAssetLegalCustodyPack",
        stringArg(tokenID),
        bytes32Arg(legalPackHash, "legalPackHash"),
        bytes32Arg(custodyAttestationHash, "custodyAttestationHash"),
        bytes32Arg(insuranceRefHash, "insuranceRefHash"),
        addressArg(valuationAuthority),
        bytes32Arg(redemptionTermsHash, "redemptionTermsHash"),
        bytes32Arg(assetStateProofHash, "assetStateProofHash"),
    ]);
}

// ── M-01 / ChatGPT-AUD-005: MiCA policy-registry builders ──────────

export function buildDeactivateTokenPolicyData(tokenID: string): string {
    return joinDataParts(["deactivateTokenPolicy", stringArg(tokenID)]);
}

export function buildSetWhitePaperCidData(tokenID: string, cid: string): string {
    return joinDataParts(["setWhitePaperCid", stringArg(tokenID), stringArg(cid)]);
}

export function buildSetRegistrationStatusData(tokenID: string, status: string): string {
    return joinDataParts(["setRegistrationStatus", stringArg(tokenID), stringArg(status)]);
}

// ── M-01: asset-manager lifecycle builders ─────────────────────────

export function buildUpdateAssetData(
    tokenID: string,
    carrierType: string,
    assetClass: string,
): string {
    return joinDataParts([
        "updateAsset",
        stringArg(tokenID),
        stringArg(carrierType),
        stringArg(assetClass),
    ]);
}

// ── M-01: identity-registry GDPR + config builders ─────────────────

export function buildDeactivateIdentityData(subject: Address): string {
    return joinDataParts(["deactivateIdentity", addressArg(subject)]);
}

export function buildEraseIdentityData(subject: Address): string {
    return joinDataParts(["eraseIdentity", addressArg(subject)]);
}

export function buildSetValidityConfigData(
    defaultRounds: bigint | number,
    maxRounds: bigint | number,
): string {
    return joinDataParts([
        "setValidityConfig",
        bigIntArg(defaultRounds),
        bigIntArg(maxRounds),
    ]);
}

// ── M-01: governance-module propose/accept/revoke builders ─────────
//
// These three endpoints are inherited from `DrwaGovernanceModule` and
// therefore appear on `asset-manager`, `identity-registry`, and
// `policy-registry` — one set of builders serves all three contracts
// because the ABI shape is identical.

export function buildSetGovernanceData(governance: Address): string {
    return joinDataParts(["setGovernance", addressArg(governance)]);
}

export function buildAcceptGovernanceData(): string {
    return joinDataParts(["acceptGovernance"]);
}

export function buildRevokeGovernanceData(): string {
    return joinDataParts(["revokeGovernance"]);
}

// ── M-01: drwa-auth-admin multisig workflow builders ───────────────

export function buildProposeUpdateCallerAddressData(
    domain: string,
    newAddress: string,
): string {
    return joinDataParts([
        "proposeUpdateCallerAddress",
        stringArg(domain),
        stringArg(newAddress),
    ]);
}

export function buildProposeAddSignerData(newSigner: Address): string {
    return joinDataParts(["proposeAddSigner", addressArg(newSigner)]);
}

export function buildProposeRemoveSignerData(signer: Address): string {
    return joinDataParts(["proposeRemoveSigner", addressArg(signer)]);
}

export function buildProposeReplaceSignerData(
    oldSigner: Address,
    newSigner: Address,
): string {
    return joinDataParts([
        "proposeReplaceSigner",
        addressArg(oldSigner),
        addressArg(newSigner),
    ]);
}

export function buildProposeChangeQuorumData(
    newQuorum: bigint | number,
): string {
    return joinDataParts(["proposeChangeQuorum", bigIntArg(newQuorum)]);
}

export function buildSignData(actionId: bigint | number): string {
    return joinDataParts(["sign", bigIntArg(actionId)]);
}

export function buildUnsignData(actionId: bigint | number): string {
    return joinDataParts(["unsign", bigIntArg(actionId)]);
}

export function buildDiscardActionData(actionId: bigint | number): string {
    return joinDataParts(["discardAction", bigIntArg(actionId)]);
}

export function buildPerformActionData(actionId: bigint | number): string {
    return joinDataParts(["performAction", bigIntArg(actionId)]);
}
