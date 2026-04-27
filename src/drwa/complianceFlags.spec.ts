import { assert } from "chai";
import { getDrwaComplianceFlags } from "./complianceFlags";

describe("test drwa compliance flags", () => {
    it("should derive stable compliance flags from token summaries", () => {
        const flags = getDrwaComplianceFlags({
            drwa: {
                regulated: true,
                globalPause: true,
                strictAuditorMode: false,
                tokenPolicyVersion: 3,
            },
        });

        assert.deepEqual(flags, {
            regulated: true,
            globalPause: true,
            strictAuditorMode: false,
            hasPolicyVersion: true,
        });
    });
});
