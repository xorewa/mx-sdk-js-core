import { assert } from "chai";
import { decodeMrvDenial, isMrvFailure, parseMrvDenial } from "./denialReason";

describe("test mrv denial helpers", () => {
    it("should decode a known MRV denial", () => {
        const denial = parseMrvDenial("GSOC_BUNDLE_HASH_MISMATCH");

        assert.deepEqual(denial, {
            domain: "mrv",
            identifier: "GSOC_BUNDLE_HASH_MISMATCH",
            code: "gsoc_bundle_hash_mismatch",
            message: "GSOC_BUNDLE_HASH_MISMATCH",
        });
    });

    it("should decode MRV denial information from materialized transaction payloads", () => {
        const denial = decodeMrvDenial({
            txHash: "abc",
            mrv: {
                denialCode: "ORACLE_NOT_AUTHORIZED",
                denialMessage: "ORACLE_NOT_AUTHORIZED",
                denialContext: "oracle",
            },
        });

        assert.deepEqual(denial, {
            domain: "mrv",
            identifier: "ORACLE_NOT_AUTHORIZED",
            code: "oracle_not_authorized",
            message: "ORACLE_NOT_AUTHORIZED",
            denialContext: "oracle",
            txHash: "abc",
        });
    });

    it("should treat MRV denials as MRV failures", () => {
        assert.isTrue(isMrvFailure({ returnMessage: "execution failed: ITMO_SERIAL_REQUIRED" }));
        assert.isFalse(isMrvFailure({ returnMessage: "generic failure" }));
    });
});
