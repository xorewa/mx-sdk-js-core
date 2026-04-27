import { assert } from "chai";
import { decodeDrwaDenial, getDrwaEventType, isRegulatedFailure, parseDrwaDenial } from "./denialReason";
import { resetDrwaMetrics, snapshotDrwaMetrics } from "./observability";

describe("test drwa denial helpers", () => {
    beforeEach(() => {
        resetDrwaMetrics();
    });

    it("should decode a known DRWA denial", () => {
        const denial = parseDrwaDenial("DRWA_KYC_REQUIRED");

        assert.deepEqual(denial, {
            domain: "drwa",
            identifier: "DRWA_KYC_REQUIRED",
            code: "kyc_required",
            message: "DRWA_KYC_REQUIRED",
        });
        assert.equal(snapshotDrwaMetrics().drwa_known_identifier, 1);
    });

    it("should decode denial information from materialized transaction payloads", () => {
        const denial = decodeDrwaDenial({
            txHash: "abc",
            drwa: {
                denialCode: "DRWA_JURISDICTION_BLOCKED",
                denialMessage: "DRWA_JURISDICTION_BLOCKED",
                denialContext: "destination",
            },
        });

        assert.deepEqual(denial, {
            domain: "drwa",
            identifier: "DRWA_JURISDICTION_BLOCKED",
            code: "jurisdiction_blocked",
            message: "DRWA_JURISDICTION_BLOCKED",
            denialContext: "destination",
            txHash: "abc",
        });
    });

    it("should treat DRWA denials as regulated failures", () => {
        assert.isTrue(isRegulatedFailure({ returnMessage: "DRWA_GLOBAL_PAUSE" }));
        assert.isFalse(isRegulatedFailure({ returnMessage: "generic failure" }));
    });

    it("should normalize free-form protocol messages and canonical aliases", () => {
        const denial = parseDrwaDenial("execution failed: DRWA_GLOBAL_PAUSE downstream");

        assert.deepEqual(denial, {
            domain: "drwa",
            identifier: "DRWA_GLOBAL_PAUSE",
            code: "token_paused",
            message: "execution failed: DRWA_GLOBAL_PAUSE downstream",
        });
        assert.equal(snapshotDrwaMetrics().drwa_denial_code_drwa_global_pause, 1);
    });

    it("should normalize unknown identifiers deterministically", () => {
        const denial = parseDrwaDenial("execution failed: DRWA_CUSTOM_POLICY_BLOCK downstream");

        assert.deepEqual(denial, {
            domain: "drwa",
            identifier: "DRWA_CUSTOM_POLICY_BLOCK",
            code: "custom_policy_block",
            message: "execution failed: DRWA_CUSTOM_POLICY_BLOCK downstream",
        });
        assert.equal(snapshotDrwaMetrics().drwa_unknown_identifier, 1);
    });

    it("should normalize newer DRWA compliance denials consistently", () => {
        const denial = parseDrwaDenial("execution failed: DRWA_TRAVEL_RULE_REQUIRED downstream");

        assert.deepEqual(denial, {
            domain: "drwa",
            identifier: "DRWA_TRAVEL_RULE_REQUIRED",
            code: "travel_rule_required",
            message: "execution failed: DRWA_TRAVEL_RULE_REQUIRED downstream",
        });
        assert.equal(snapshotDrwaMetrics().drwa_denial_code_drwa_travel_rule_required, 1);
    });

    it("should extract DRWA event identifiers", () => {
        assert.equal(getDrwaEventType({ identifier: "drwaTokenPolicy" }), "drwaTokenPolicy");
        assert.equal(getDrwaEventType({ topics: [Buffer.from("drwaWindDownInitiated")] }), "drwaWindDownInitiated");
    });
});
