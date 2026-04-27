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
