import { assert } from "chai";
import { Address } from "../core/address";
import { utf8ToHex } from "../core/utils.codec";
import {
    buildAnchorReportV2Data,
    buildAnchorGsocReserveProofData,
    buildAnchorReserveProofData,
    buildBurnAndRetireGsocData,
    buildCancelReservationData,
    buildConfirmRetirementBurnData,
    buildCreateIssuanceLotData,
    buildCreateVerificationCaseData,
    buildInitiateRetirementData,
    buildRecordIssuanceLotReversalData,
    buildRecordSerialRetirementData,
    buildRegisterGsocBundleData,
    buildRegisterMethodologyData,
    buildRegisterProjectData,
    buildRegisterSerialBatchData,
    buildReserveSerialData,
    buildRetireIssuanceLotData,
    decodeMrvReportAnchoredV2Event,
} from "./builders";

describe("mrv builders", () => {
    it("builds registerMethodology data", () => {
        const data = buildRegisterMethodologyData("meth-1", "v1.0", "sha256:pack", "draft", 10n, 0n);
        assert.equal(
            data,
            `registerMethodology@${utf8ToHex("meth-1")}@${utf8ToHex("v1.0")}` +
                `@${utf8ToHex("sha256:pack")}@${utf8ToHex("draft")}@0a@00`,
        );
    });

    it("builds registerProject data", () => {
        const data = buildRegisterProjectData("project-1", "tenant-1", "asset-1", "2026-Q1", "meth-1", "v1", "registered");
        assert.equal(
            data,
            `registerProject@${utf8ToHex("project-1")}@${utf8ToHex("tenant-1")}` +
                `@${utf8ToHex("asset-1")}@${utf8ToHex("2026-Q1")}` +
                `@${utf8ToHex("meth-1")}@${utf8ToHex("v1")}@${utf8ToHex("registered")}`,
        );
    });

    it("builds verification and issuance lifecycle data", () => {
        const assignee = Address.newFromBech32(
            "erd1qqqqqqqqqqqqqpgqvrsdh798pvd4x09x0argyscxc9h7lzfhqz4sttlatg",
        );
        const verification = buildCreateVerificationCaseData("case-1", "project", "project-1", assignee, 11n);
        assert.equal(
            verification,
            `createVerificationCase@${utf8ToHex("case-1")}@${utf8ToHex("project")}` +
                `@${utf8ToHex("project-1")}@${assignee.getPublicKey().toString("hex")}@0b`,
        );

        const issuance = buildCreateIssuanceLotData("lot-1", "project-1", "case-1", 2026n, 1234500n, "");
        assert.include(issuance, "createIssuanceLot");
        assert.include(issuance, utf8ToHex("lot-1"));
        assert.equal(buildRetireIssuanceLotData("lot-1"), `retireIssuanceLot@${utf8ToHex("lot-1")}`);
    });

    it("builds anchorReportV2 data", () => {
        const data = buildAnchorReportV2Data(
            "report-1",
            "tenant-1",
            "farm-1",
            "season-1",
            "project-1",
            "sha256:report",
            "sha256",
            "json-canonical",
            3n,
            1729818000n,
            "sha256:manifest",
        );

        assert.equal(
            data,
            `anchorReportV2@${utf8ToHex("report-1")}@${utf8ToHex("tenant-1")}` +
                `@${utf8ToHex("farm-1")}@${utf8ToHex("season-1")}@${utf8ToHex("project-1")}` +
                `@${utf8ToHex("sha256:report")}@${utf8ToHex("sha256")}@${utf8ToHex("json-canonical")}` +
                `@03@671aed90@${utf8ToHex("sha256:manifest")}`,
        );
    });

    it("builds adjacent carbon, GSOC serial, and reserve-proof data", () => {
        const beneficiary = Address.newFromBech32(
            "erd1qqqqqqqqqqqqqpgqvrsdh798pvd4x09x0argyscxc9h7lzfhqz4sttlatg",
        );

        assert.equal(
            buildInitiateRetirementData("ret-1", "lot-1", "project-1", 1000n, beneficiary),
            `initiateRetirement@${utf8ToHex("ret-1")}@${utf8ToHex("lot-1")}` +
                `@${utf8ToHex("project-1")}@03e8@${beneficiary.getPublicKey().toString("hex")}`,
        );
        assert.equal(buildConfirmRetirementBurnData("ret-1", "txhash"), `confirmRetirementBurn@${utf8ToHex("ret-1")}@${utf8ToHex("txhash")}`);
        assert.equal(
            buildRecordIssuanceLotReversalData("lot-1", 50n, "lot-2"),
            `recordIssuanceLotReversal@${utf8ToHex("lot-1")}@32@${utf8ToHex("lot-2")}`,
        );
        assert.equal(
            buildRegisterGsocBundleData("PAI-1", 2n, "b".repeat(32)),
            `registerGsocBundle@${utf8ToHex("PAI-1")}@02@${utf8ToHex("b".repeat(32))}`,
        );
        assert.equal(
            buildBurnAndRetireGsocData("ITMO-1", 25n, "Beneficiary", beneficiary),
            `burnAndRetireGsoc@${utf8ToHex("ITMO-1")}@19@${utf8ToHex("Beneficiary")}@${beneficiary.getPublicKey().toString("hex")}`,
        );
        assert.equal(buildReserveSerialData("ITMO-1"), `reserveSerial@${utf8ToHex("ITMO-1")}`);
        assert.equal(
            buildRegisterSerialBatchData("ITMO-1", "project-1", 2026n, "0001", "0100", 100n),
            `registerSerialBatch@${utf8ToHex("ITMO-1")}@${utf8ToHex("project-1")}@07ea@${utf8ToHex("0001")}@${utf8ToHex("0100")}@64`,
        );
        assert.equal(buildCancelReservationData("ITMO-1"), `cancelReservation@${utf8ToHex("ITMO-1")}`);
        assert.equal(
            buildRecordSerialRetirementData("ITMO-1", "Beneficiary", beneficiary, "burn-tx"),
            `recordRetirement@${utf8ToHex("ITMO-1")}@${utf8ToHex("Beneficiary")}@${beneficiary.getPublicKey().toString("hex")}@${utf8ToHex("burn-tx")}`,
        );
        assert.equal(
            buildAnchorReserveProofData("DVCU-123", 1000n, 100n, 200n, "m".repeat(32), 55n),
            `anchorReserveProof@${utf8ToHex("DVCU-123")}@03e8@64@c8@${utf8ToHex("m".repeat(32))}@37`,
        );
        assert.equal(
            buildAnchorGsocReserveProofData("project-1", 100n, 10n, 2n, "h".repeat(32), 56n),
            `anchorGsocReserveProof@${utf8ToHex("project-1")}@64@0a@02@${utf8ToHex("h".repeat(32))}@38`,
        );
    });

    it("decodes mrvReportAnchoredV2 event data", () => {
        const event = decodeMrvReportAnchoredV2Event(
            [utf8ToHex("report-1"), utf8ToHex("tenant-1"), utf8ToHex("farm-1"), utf8ToHex("season-1")],
            [
                utf8ToHex("sha256:report"),
                utf8ToHex("sha256"),
                utf8ToHex("json-canonical"),
                "03",
                "671aed90",
                utf8ToHex("project-1"),
                utf8ToHex("sha256:manifest"),
            ],
        );

        assert.equal(event.reportID, "report-1");
        assert.equal(event.methodologyVersion, 3n);
        assert.equal(event.anchoredAt, 1729818000n);
        assert.equal(event.publicProjectID, "project-1");
    });
});
