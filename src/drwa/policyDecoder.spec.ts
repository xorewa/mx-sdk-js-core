import { assert } from "chai";
import { getDrwaPolicySummary, isDrwaToken } from "./policyDecoder";

describe("test drwa policy decoder", () => {
    it("should decode token-side DRWA summaries", () => {
        const summary = getDrwaPolicySummary({
            identifier: "RWA-123456",
            drwa: {
                regulated: true,
                tokenPolicyVersion: 7,
                globalPause: false,
                strictAuditorMode: true,
                travel_rule_required: true,
                sanctions_screening_enabled: false,
            },
        });

        assert.deepEqual(summary, {
            regulated: true,
            tokenPolicyVersion: 7,
            globalPause: false,
            strictAuditorMode: true,
            travelRuleRequired: true,
            sanctionsScreeningEnabled: false,
        });
        assert.isTrue(isDrwaToken({ drwa: { regulated: true } }));
    });

    it("should return undefined for non-DRWA tokens", () => {
        assert.isUndefined(getDrwaPolicySummary({ identifier: "TEST-123456" }));
        assert.isFalse(isDrwaToken({ identifier: "TEST-123456" }));
    });
});
