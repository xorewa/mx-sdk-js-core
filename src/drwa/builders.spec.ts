import { assert } from "chai";
import { Address } from "../core/address";
import { utf8ToHex } from "../core/utils.codec";
import {
    SyncCallerDomain,
    SyncOperationType,
    buildAttachAssetLegalCustodyPackData,
    buildRegisterAssetData,
    buildRegisterIdentityCommitmentData,
    buildRecordAttestationData,
    buildSetPolicyRegistryAddressData,
    buildSetTokenPolicyData,
    buildSyncEnvelopePayload,
    buildSyncHookPayload,
    buildSyncHolderComplianceData,
    newAuthorizedCallerUpdateSyncOperation,
    newHolderMirrorSyncOperation,
} from "./builders";

function listBytesHex(values: string[]): string {
    const parts: Buffer[] = [Buffer.alloc(4)];
    parts[0].writeUInt32BE(values.length, 0);

    for (const value of values) {
        const bytes = Buffer.from(value, "utf8");
        const len = Buffer.alloc(4);
        len.writeUInt32BE(bytes.length, 0);
        parts.push(len, bytes);
    }

    return Buffer.concat(parts).toString("hex");
}

describe("drwa builders", () => {
    it("builds registerAsset data", () => {
        const data = buildRegisterAssetData("CARBON-123", "commodity", "carbon");
        assert.equal(
            data,
            "registerAsset@434152424f4e2d313233@636f6d6d6f64697479@636172626f6e",
        );
    });

    it("builds setPolicyRegistryAddress data", () => {
        const policyRegistry = Address.newFromBech32(
            "erd1qqqqqqqqqqqqqpgqvrsdh798pvd4x09x0argyscxc9h7lzfhqz4sttlatg",
        );
        const data = buildSetPolicyRegistryAddressData(policyRegistry);

        assert.equal(data, `setPolicyRegistryAddress@${policyRegistry.getPublicKey().toString("hex")}`);
    });

    it("builds syncHolderCompliance data", () => {
        const holder = Address.newFromBech32(
            "erd1qqqqqqqqqqqqqpgqvrsdh798pvd4x09x0argyscxc9h7lzfhqz4sttlatg",
        );
        const holderHex = holder.getPublicKey().toString("hex");
        const data = buildSyncHolderComplianceData(
            "CARBON-123",
            holder,
            "approved",
            "approved",
            "QIB",
            "US",
            9n,
            true,
            false,
            true,
        );
        assert.equal(
            data,
            `syncHolderCompliance@${utf8ToHex("CARBON-123")}@${holderHex}` +
                `@${utf8ToHex("approved")}@${utf8ToHex("approved")}` +
                `@${utf8ToHex("QIB")}@${utf8ToHex("US")}@09@01@00@01` +
                `@00@00@00@@@00`,
        );
    });

    it("builds registerIdentityCommitment data", () => {
        const subject = Address.newFromBech32(
            "erd1qqqqqqqqqqqqqpgqvrsdh798pvd4x09x0argyscxc9h7lzfhqz4sttlatg",
        );
        const identityRefHash = Buffer.alloc(32, 0x11);
        const data = buildRegisterIdentityCommitmentData(subject, identityRefHash, "IN", "COMPANY");

        assert.equal(
            data,
            `registerIdentityCommitment@${subject.getPublicKey().toString("hex")}` +
                `@${identityRefHash.toString("hex")}@${utf8ToHex("IN")}@${utf8ToHex("COMPANY")}`,
        );
    });

    it("rejects short registerIdentityCommitment hashes", () => {
        const subject = Address.newFromBech32(
            "erd1qqqqqqqqqqqqqpgqvrsdh798pvd4x09x0argyscxc9h7lzfhqz4sttlatg",
        );

        assert.throws(
            () => buildRegisterIdentityCommitmentData(subject, Buffer.from("short"), "IN", "COMPANY"),
            "identityRefHash must be 32 bytes",
        );
    });

    it("builds attachAssetLegalCustodyPack data", () => {
        const valuationAuthority = Address.newFromBech32(
            "erd1qqqqqqqqqqqqqpgqvrsdh798pvd4x09x0argyscxc9h7lzfhqz4sttlatg",
        );
        const legalPackHash = Buffer.alloc(32, 0x21);
        const custodyHash = Buffer.alloc(32, 0x22);
        const insuranceHash = Buffer.alloc(32, 0x23);
        const redemptionHash = Buffer.alloc(32, 0x24);
        const stateHash = Buffer.alloc(32, 0x25);

        const data = buildAttachAssetLegalCustodyPackData(
            "CARBON-123",
            legalPackHash,
            custodyHash,
            insuranceHash,
            valuationAuthority,
            redemptionHash,
            stateHash,
        );

        assert.equal(
            data,
            `attachAssetLegalCustodyPack@${utf8ToHex("CARBON-123")}` +
                `@${legalPackHash.toString("hex")}@${custodyHash.toString("hex")}` +
                `@${insuranceHash.toString("hex")}@${valuationAuthority.getPublicKey().toString("hex")}` +
                `@${redemptionHash.toString("hex")}@${stateHash.toString("hex")}`,
        );
    });

    it("rejects short legal custody pack hashes", () => {
        const valuationAuthority = Address.newFromBech32(
            "erd1qqqqqqqqqqqqqpgqvrsdh798pvd4x09x0argyscxc9h7lzfhqz4sttlatg",
        );

        assert.throws(
            () =>
                buildAttachAssetLegalCustodyPackData(
                    "CARBON-123",
                    Buffer.from("short"),
                    Buffer.alloc(32, 0x22),
                    Buffer.alloc(32, 0x23),
                    valuationAuthority,
                    Buffer.alloc(32, 0x24),
                    Buffer.alloc(32, 0x25),
                ),
            "legalPackHash must be 32 bytes",
        );
    });

    it("builds setTokenPolicy data", () => {
        const data = buildSetTokenPolicyData(
            "CARBON-123",
            true,
            false,
            true,
            false,
            ["QIB", "ACCREDITED"],
            ["SG", "US"],
        );
        assert.equal(
            data,
            `setTokenPolicy@${utf8ToHex("CARBON-123")}@01@00@01@00` +
                `@${listBytesHex(["QIB", "ACCREDITED"])}` +
                `@${listBytesHex(["SG", "US"])}@00@00`,
        );
        assert.equal(data.split("@").length, 10);
    });

    it("builds setTokenPolicy data with empty allow-lists", () => {
        const data = buildSetTokenPolicyData("CARBON-123", false, false, false, false, [], []);

        assert.equal(
            data,
            `setTokenPolicy@${utf8ToHex("CARBON-123")}@00@00@00@00@${listBytesHex([])}@${listBytesHex([])}@00@00`,
        );
        assert.equal(data.split("@").length, 10);
    });

    it("builds recordAttestation data", () => {
        const subject = Address.newFromBech32(
            "erd1qqqqqqqqqqqqqpgqvrsdh798pvd4x09x0argyscxc9h7lzfhqz4sttlatg",
        );
        const subjectHex = subject.getPublicKey().toString("hex");
        const data = buildRecordAttestationData("CARBON-123", subject, "kyc", "hash-1", true);
        assert.equal(
            data,
            `recordAttestation@${utf8ToHex("CARBON-123")}@${subjectHex}` +
                `@${utf8ToHex("kyc")}@${utf8ToHex("hash-1")}@01`,
        );
    });

    it("builds canonical sync envelope payload", () => {
        const payload = buildSyncEnvelopePayload(SyncCallerDomain.PolicyRegistry, [
            {
                operationType: SyncOperationType.TokenPolicy,
                tokenID: "TOK-aabbcc",
                version: 1n,
                body: Buffer.from("{}"),
            },
        ]);

        assert.equal(payload.readUInt16BE(0), 1);
        assert.equal(payload[2], 0);
        assert.equal(payload[3], 0);
        assert.equal(payload.subarray(8, 18).toString("utf8"), "TOK-aabbcc");
        assert.equal(payload.readUInt32BE(18), 32);
        assert.equal(payload.subarray(22, 54).equals(Buffer.alloc(32)), true);
        assert.equal(Number(payload.readBigUInt64BE(54)), 1);
        assert.equal(payload.subarray(66, 68).toString("utf8"), "{}");
    });

    it("builds sync hook payload with 32-byte hash prefix", () => {
        const hookPayload = buildSyncHookPayload(SyncCallerDomain.AuthAdmin, [
            {
                operationType: SyncOperationType.AuthorizedCallerUpdate,
                tokenID: SyncCallerDomain.PolicyRegistry,
                version: 1n,
                body: Buffer.from("0123456789abcdef"),
            },
        ]);
        const canonical = buildSyncEnvelopePayload(SyncCallerDomain.AuthAdmin, [
            {
                operationType: SyncOperationType.AuthorizedCallerUpdate,
                tokenID: SyncCallerDomain.PolicyRegistry,
                version: 1n,
                body: Buffer.from("0123456789abcdef"),
            },
        ]);

        assert.equal(hookPayload.subarray(32).equals(canonical), true);
    });

    it("builds typed sync operations", () => {
        const mirror = newHolderMirrorSyncOperation("TOK-1", Buffer.from("holder"), 7n, Buffer.from("{}"));
        assert.equal(mirror.operationType, SyncOperationType.HolderMirror);
        assert.equal(mirror.tokenID, "TOK-1");
        assert.equal(Buffer.from(mirror.holder!).toString("utf8"), "holder");

        const auth = newAuthorizedCallerUpdateSyncOperation(
            SyncCallerDomain.PolicyRegistry,
            2n,
            Buffer.from("abcd"),
        );
        assert.equal(auth.operationType, SyncOperationType.AuthorizedCallerUpdate);
        assert.equal(auth.tokenID, SyncCallerDomain.PolicyRegistry);
        assert.isUndefined(auth.holder);
    });
});
