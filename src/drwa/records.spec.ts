import { assert } from "chai";
import {
    AuthActionKind,
    decodeHolderAuditorAuthorizationRecord,
    decodeHolderMirrorRecord,
    decodeHolderProfileRecord,
} from "./records";
import type { AttestationRecord, AuthActionRecord } from "./records";

describe("drwa records", () => {
    it("decodes holder mirror records", () => {
        const body = recordBody([
            u64(7n),
            str("approved"),
            str("clear"),
            str("QIB"),
            str("SG"),
            u64(99n),
            bool(true),
            bool(false),
            bool(false),
            u64(4n),
        ]);

        const record = decodeHolderMirrorRecord(body);

        assert.equal(record.holderPolicyVersion, 7n);
        assert.equal(record.kycStatus, "approved");
        assert.equal(record.amlStatus, "clear");
        assert.equal(record.investorClass, "QIB");
        assert.equal(record.jurisdictionCode, "SG");
        assert.equal(record.expiryRound, 99n);
        assert.equal(record.transferLocked, true);
        assert.equal(record.receiveLocked, false);
        assert.equal(record.auditorAuthorized, false);
        assert.equal(record.policyVersionEvaluated, 4n);
        assert.equal(record.lockUntilRound, 0n);
        assert.equal(record.travelRuleAttested, false);
        assert.equal(record.sanctionsCleared, false);
        assert.equal(record.sanctionsScreeningCid, "");
        assert.equal(record.uboParentEntity, "");
        assert.equal(record.ownershipPct, 0);
    });

    it("decodes JSON holder mirror records with extension fields", () => {
        const body = Buffer.from(
            JSON.stringify({
                holder_policy_version: 7,
                kyc_status: "approved",
                aml_status: "clear",
                investor_class: "QIB",
                jurisdiction_code: "SG",
                expiry_round: 99,
                transfer_locked: true,
                receive_locked: false,
                auditor_authorized: true,
                policy_version_evaluated: 4,
                lock_until_round: 123,
                travel_rule_attested: true,
                sanctions_cleared: true,
                sanctions_screening_cid: "cid:screening/123",
                ubo_parent_entity: "entity:parent-1",
                ownership_pct: 2500,
            }),
            "utf8",
        );

        const record = decodeHolderMirrorRecord(body);

        assert.equal(record.holderPolicyVersion, 7n);
        assert.equal(record.kycStatus, "approved");
        assert.equal(record.amlStatus, "clear");
        assert.equal(record.investorClass, "QIB");
        assert.equal(record.jurisdictionCode, "SG");
        assert.equal(record.expiryRound, 99n);
        assert.equal(record.transferLocked, true);
        assert.equal(record.receiveLocked, false);
        assert.equal(record.auditorAuthorized, true);
        assert.equal(record.policyVersionEvaluated, 4n);
        assert.equal(record.lockUntilRound, 123n);
        assert.equal(record.travelRuleAttested, true);
        assert.equal(record.sanctionsCleared, true);
        assert.equal(record.sanctionsScreeningCid, "cid:screening/123");
        assert.equal(record.uboParentEntity, "entity:parent-1");
        assert.equal(record.ownershipPct, 2500);
    });

    it("decodes holder profile records", () => {
        const body = recordBody([
            u64(3n),
            str("pending"),
            str("review"),
            str("ACCREDITED"),
            str("IN"),
            u64(44n),
        ]);

        const record = decodeHolderProfileRecord(body);

        assert.equal(record.holderProfileVersion, 3n);
        assert.equal(record.kycStatus, "pending");
        assert.equal(record.amlStatus, "review");
        assert.equal(record.investorClass, "ACCREDITED");
        assert.equal(record.jurisdictionCode, "IN");
        assert.equal(record.expiryRound, 44n);
    });

    it("decodes holder auditor authorization records", () => {
        const record = decodeHolderAuditorAuthorizationRecord(recordBody([u64(11n), bool(true)]));

        assert.equal(record.holderAuditorAuthorizationVersion, 11n);
        assert.equal(record.auditorAuthorized, true);
    });

    it("rejects trailing bytes", () => {
        const body = recordBody([
            u64(1n),
            str("approved"),
            str("clear"),
            str("QIB"),
            str("SG"),
            u64(2n),
            bool(false),
            bool(false),
            bool(false),
            Buffer.from([255]),
        ]);

        assert.throws(() => decodeHolderMirrorRecord(body), "holder mirror record has 1 trailing bytes");
    });

    it("exports typed attestation and auth action records", () => {
        const attestation: AttestationRecord = {
            tokenID: "CARBON-123",
            subject: Buffer.alloc(32, 1),
            attestationType: "kyc",
            evidenceHash: "hash-1",
            approved: true,
            attestedRound: 12n,
        };
        const action: AuthActionRecord = {
            kind: AuthActionKind.ChangeQuorum,
            newQuorum: 3n,
        };

        assert.equal(attestation.tokenID, "CARBON-123");
        assert.equal(action.kind, "change_quorum");
    });
});

function recordBody(parts: Buffer[]): Buffer {
    return Buffer.concat(parts);
}

function u64(value: bigint): Buffer {
    const out = Buffer.alloc(8);
    out.writeBigUInt64BE(value);
    return out;
}

function str(value: string): Buffer {
    const raw = Buffer.from(value, "utf8");
    const out = Buffer.alloc(4);
    out.writeUInt32BE(raw.length);
    return Buffer.concat([out, raw]);
}

function bool(value: boolean): Buffer {
    return Buffer.from([value ? 1 : 0]);
}
