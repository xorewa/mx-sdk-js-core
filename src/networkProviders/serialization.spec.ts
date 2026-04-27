import assert from "assert";
import JSONbigFactory from "json-bigint";

describe("test JSON serialization", function () {
    it("should not deserialize", async function () {
        const JSONbig = JSONbigFactory;
        const data = `{"Costum":{"foo_constructor":1}}`;
        assert.throws(() => JSONbig.parse(data));
    });

    it("should deserialize", async function () {
        const JSONbig = JSONbigFactory({ constructorAction: "ignore" });
        const data = `{"Costum":{"foo_constructor":1}}`;
        JSONbig.parse(data);
    });
});
