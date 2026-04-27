import { assert } from "chai";
import { getDrwaPolicySummary, isDrwaToken } from "./policyDecoder";

describe("test drwa policy decoder", () => {
    it("should decode token-side DRWA summaries", () => {
        const summary = getDrwaPolicySummary({
            identifier: "RWA-123456",
            drwa: {
                regulated: true,
                policyId: "policy-1",
                tokenPolicyVersion: 7,
                globalPause: false,
                strictAuditorMode: true,
            },
        });

        assert.deepEqual(summary, {
            regulated: true,
            policyId: "policy-1",
            tokenPolicyVersion: 7,
            globalPause: false,
            strictAuditorMode: true,
        });
        assert.isTrue(isDrwaToken({ drwa: { regulated: true } }));
    });

    it("should return undefined for non-DRWA tokens", () => {
        assert.isUndefined(getDrwaPolicySummary({ identifier: "TEST-123456" }));
        assert.isFalse(isDrwaToken({ identifier: "TEST-123456" }));
    });
});
