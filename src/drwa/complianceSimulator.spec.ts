import { strict as assert } from "assert";
import { ComplianceSimulator } from "./complianceSimulator";

describe("ComplianceSimulator", () => {
    it("allows non-regulated tokens", () => {
        const sim = new ComplianceSimulator();
        const result = sim.simulate({
            policy: { regulated: false },
            sender: {},
            receiver: {},
        });

        assert.equal(result.pass, true);
        assert.deepEqual(result.denials, []);
    });

    it("denies paused tokens", () => {
        const sim = new ComplianceSimulator();
        const result = sim.simulate({
            policy: { regulated: true, globalPause: true },
            sender: {},
            receiver: {},
        });

        assert.equal(result.pass, false);
        assert.deepEqual(result.denials, ["DRWA_TOKEN_PAUSED"]);
    });

    it("uses registered policy and aggregates matching denials", () => {
        const sim = new ComplianceSimulator();
        sim.registerPolicy({
            tokenIdentifier: "CARBON-123",
            regulated: true,
            travelRuleRequired: true,
            allowedJurisdictions: ["SG"],
        });

        const result = sim.simulate({
            tokenIdentifier: "CARBON-123",
            sender: { kycApproved: true, amlApproved: true, travelRuleAttested: true, jurisdiction: "SG" },
            receiver: { kycApproved: true, amlApproved: true, travelRuleAttested: false, jurisdiction: "US" },
        });

        assert.equal(result.pass, false);
        assert.deepEqual(result.denials, ["DRWA_TRAVEL_RULE_REQUIRED", "DRWA_JURISDICTION_BLOCKED"]);
    });
});
