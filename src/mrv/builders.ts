import { Address } from "../core/address";
import { ARGUMENTS_SEPARATOR } from "../core/constants";
import { numberToPaddedHex, utf8ToHex } from "../core/utils.codec";

function join(parts: string[]): string {
    return parts.join(ARGUMENTS_SEPARATOR);
}

function stringArg(value: string): string {
    return utf8ToHex(value);
}

function uintArg(value: bigint | number): string {
    return numberToPaddedHex(value);
}

function addressArg(value: Address): string {
    return Buffer.from(value.getPublicKey()).toString("hex");
}

export interface MrvReportAnchoredV2Event {
    reportID: string;
    publicTenantID: string;
    publicFarmID: string;
    publicSeasonID: string;
    reportHash: string;
    hashAlgo: string;
    canonicalization: string;
    methodologyVersion: bigint;
    anchoredAt: bigint;
    publicProjectID: string;
    evidenceManifestHash: string;
}

export function buildRegisterMethodologyData(
    methodologyID: string,
    versionLabel: string,
    packDigest: string,
    approvalStatus: string,
    effectiveFrom: bigint | number,
    effectiveTo: bigint | number,
): string {
    return join([
        "registerMethodology",
        stringArg(methodologyID),
        stringArg(versionLabel),
        stringArg(packDigest),
        stringArg(approvalStatus),
        uintArg(effectiveFrom),
        uintArg(effectiveTo),
    ]);
}

export function buildRegisterProjectData(
    projectID: string,
    tenantID: string,
    assetID: string,
    reportingPeriodID: string,
    methodologyID: string,
    methodologyVersionLabel: string,
    status: string,
): string {
    return join([
        "registerProject",
        stringArg(projectID),
        stringArg(tenantID),
        stringArg(assetID),
        stringArg(reportingPeriodID),
        stringArg(methodologyID),
        stringArg(methodologyVersionLabel),
        stringArg(status),
    ]);
}

export function buildRegisterEvidenceData(
    evidenceID: string,
    entityType: string,
    entityID: string,
    evidenceHash: string,
    manifestHash: string,
    submittedAt: bigint | number,
): string {
    return join([
        "registerEvidence",
        stringArg(evidenceID),
        stringArg(entityType),
        stringArg(entityID),
        stringArg(evidenceHash),
        stringArg(manifestHash),
        uintArg(submittedAt),
    ]);
}

export function buildCreateVerificationCaseData(
    caseID: string,
    targetType: string,
    targetID: string,
    assignee: Address,
    updatedAt: bigint | number,
): string {
    return join([
        "createVerificationCase",
        stringArg(caseID),
        stringArg(targetType),
        stringArg(targetID),
        addressArg(assignee),
        uintArg(updatedAt),
    ]);
}

export function buildUpdateVerificationCaseData(
    caseID: string,
    status: string,
    assignee: Address,
    verifierStatementHash: string,
    verifierAttestationRef: string,
    updatedAt: bigint | number,
): string {
    return join([
        "updateVerificationCase",
        stringArg(caseID),
        stringArg(status),
        addressArg(assignee),
        stringArg(verifierStatementHash),
        stringArg(verifierAttestationRef),
        uintArg(updatedAt),
    ]);
}

export function buildCreateIssuanceLotData(
    lotID: string,
    projectID: string,
    verificationCaseID: string,
    vintage: bigint | number,
    quantityScaled: bigint | number,
    replacementForLotID: string,
): string {
    return join([
        "createIssuanceLot",
        stringArg(lotID),
        stringArg(projectID),
        stringArg(verificationCaseID),
        uintArg(vintage),
        uintArg(quantityScaled),
        stringArg(replacementForLotID),
    ]);
}

export function buildRetireIssuanceLotData(lotID: string): string {
    return join(["retireIssuanceLot", stringArg(lotID)]);
}

export function buildReverseIssuanceLotData(
    lotID: string,
    reversedAmountScaled: bigint | number,
    replacementLotID: string,
): string {
    return join(["reverseIssuanceLot", stringArg(lotID), uintArg(reversedAmountScaled), stringArg(replacementLotID)]);
}

export function buildInitiateRetirementData(
    retirementID: string,
    lotID: string,
    projectID: string,
    amountScaled: bigint | number,
    beneficiary: Address,
): string {
    return join([
        "initiateRetirement",
        stringArg(retirementID),
        stringArg(lotID),
        stringArg(projectID),
        uintArg(amountScaled),
        addressArg(beneficiary),
    ]);
}

export function buildConfirmRetirementBurnData(retirementID: string, burnTxHash: string): string {
    return join(["confirmRetirementBurn", stringArg(retirementID), stringArg(burnTxHash)]);
}

export function buildRecordIssuanceLotReversalData(
    lotID: string,
    reversedAmountScaled: bigint | number,
    replacementLotID: string,
): string {
    return join(["recordIssuanceLotReversal", stringArg(lotID), uintArg(reversedAmountScaled), stringArg(replacementLotID)]);
}

export function buildRegisterGsocBundleData(
    paiID: string,
    monitoringPeriodN: bigint | number,
    bundleHash: string,
): string {
    return join(["registerGsocBundle", stringArg(paiID), uintArg(monitoringPeriodN), stringArg(bundleHash)]);
}

export function buildBurnAndRetireGsocData(
    itmoSerial: string,
    amountScaled: bigint | number,
    beneficiaryName: string,
    beneficiaryAddress: Address,
): string {
    return join([
        "burnAndRetireGsoc",
        stringArg(itmoSerial),
        uintArg(amountScaled),
        stringArg(beneficiaryName),
        addressArg(beneficiaryAddress),
    ]);
}

export function buildReserveSerialData(itmoSerial: string): string {
    return join(["reserveSerial", stringArg(itmoSerial)]);
}

export function buildRegisterSerialBatchData(
    itmoSerial: string,
    projectID: string,
    vintageYear: bigint | number,
    serialStart: string,
    serialEnd: string,
    quantity: bigint | number,
): string {
    return join([
        "registerSerialBatch",
        stringArg(itmoSerial),
        stringArg(projectID),
        uintArg(vintageYear),
        stringArg(serialStart),
        stringArg(serialEnd),
        uintArg(quantity),
    ]);
}

export function buildCancelReservationData(itmoSerial: string): string {
    return join(["cancelReservation", stringArg(itmoSerial)]);
}

export function buildRecordSerialRetirementData(
    itmoSerial: string,
    beneficiaryName: string,
    beneficiaryAddress: Address,
    burnTxHash: string,
): string {
    return join([
        "recordRetirement",
        stringArg(itmoSerial),
        stringArg(beneficiaryName),
        addressArg(beneficiaryAddress),
        stringArg(burnTxHash),
    ]);
}

export function buildAnchorReserveProofData(
    tokenID: string,
    totalSupplyScaled: bigint | number,
    totalBufferScaled: bigint | number,
    totalRetiredScaled: bigint | number,
    merkleRoot: string,
    snapshotBlock: bigint | number,
): string {
    return join([
        "anchorReserveProof",
        stringArg(tokenID),
        uintArg(totalSupplyScaled),
        uintArg(totalBufferScaled),
        uintArg(totalRetiredScaled),
        stringArg(merkleRoot),
        uintArg(snapshotBlock),
    ]);
}

export function buildAnchorGsocReserveProofData(
    projectID: string,
    totalIssued: bigint | number,
    totalRetired: bigint | number,
    serialCount: bigint | number,
    itmoSerialHash: string,
    snapshotBlock: bigint | number,
): string {
    return join([
        "anchorGsocReserveProof",
        stringArg(projectID),
        uintArg(totalIssued),
        uintArg(totalRetired),
        uintArg(serialCount),
        stringArg(itmoSerialHash),
        uintArg(snapshotBlock),
    ]);
}

export function buildAnchorReportV2Data(
    reportID: string,
    publicTenantID: string,
    publicFarmID: string,
    publicSeasonID: string,
    publicProjectID: string,
    reportHash: string,
    hashAlgo: string,
    canonicalization: string,
    methodologyVersion: bigint | number,
    anchoredAt: bigint | number,
    evidenceManifestHash: string,
): string {
    return join([
        "anchorReportV2",
        stringArg(reportID),
        stringArg(publicTenantID),
        stringArg(publicFarmID),
        stringArg(publicSeasonID),
        stringArg(publicProjectID),
        stringArg(reportHash),
        stringArg(hashAlgo),
        stringArg(canonicalization),
        uintArg(methodologyVersion),
        uintArg(anchoredAt),
        stringArg(evidenceManifestHash),
    ]);
}

export function buildAmendReportV2Data(
    reportID: string,
    publicTenantID: string,
    publicFarmID: string,
    publicSeasonID: string,
    publicProjectID: string,
    reportHash: string,
    hashAlgo: string,
    canonicalization: string,
    methodologyVersion: bigint | number,
    anchoredAt: bigint | number,
    evidenceManifestHash: string,
): string {
    return buildAnchorReportV2Data(
        reportID,
        publicTenantID,
        publicFarmID,
        publicSeasonID,
        publicProjectID,
        reportHash,
        hashAlgo,
        canonicalization,
        methodologyVersion,
        anchoredAt,
        evidenceManifestHash,
    ).replace(/^anchorReportV2/, "amendReportV2");
}

export function decodeMrvReportAnchoredV2Event(topics: string[], additionalData: string[]): MrvReportAnchoredV2Event {
    return {
        reportID: decodeText(topics[0]),
        publicTenantID: decodeText(topics[1]),
        publicFarmID: decodeText(topics[2]),
        publicSeasonID: decodeText(topics[3]),
        reportHash: decodeText(additionalData[0]),
        hashAlgo: decodeText(additionalData[1]),
        canonicalization: decodeText(additionalData[2]),
        methodologyVersion: decodeUint(additionalData[3]),
        anchoredAt: decodeUint(additionalData[4]),
        publicProjectID: decodeText(additionalData[5]),
        evidenceManifestHash: decodeText(additionalData[6]),
    };
}

function decodeText(value: string | undefined): string {
    if (!value) {
        return "";
    }
    if (/^[0-9a-fA-F]+$/.test(value) && value.length % 2 === 0) {
        return Buffer.from(value, "hex").toString("utf8");
    }
    return value;
}

function decodeUint(value: string | undefined): bigint {
    if (!value) {
        return 0n;
    }
    if (/^[0-9a-fA-F]+$/.test(value)) {
        return BigInt(`0x${value}`);
    }
    return BigInt(value);
}
