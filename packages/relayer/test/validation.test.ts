// Unit tests for request validation and helpers. No chain needed.
import { describe, expect, it } from "vitest";
import { relayBodySchema, toForwardRequest } from "../src/routes/relay.js";
import { toJsonSafe } from "../src/json.js";
import { ROLE_IDS, roleName } from "../src/roles.js";
import { Footprint } from "../src/footprint.js";

const validBody = {
  from: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
  to: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  value: "0",
  gas: "200000",
  deadline: 1_900_000_000,
  data: "0x1234",
  signature: "0x" + "ab".repeat(65),
};

describe("relay body schema", () => {
  it("accepts a well formed request and converts numbers to bigint", () => {
    const parsed = relayBodySchema.parse(validBody);
    const request = toForwardRequest(parsed);
    expect(request.gas).toBe(200_000n);
    expect(request.value).toBe(0n);
    expect(request.deadline).toBe(1_900_000_000);
  });

  it("defaults value to zero when omitted", () => {
    const { value: _omitted, ...withoutValue } = validBody;
    expect(relayBodySchema.parse(withoutValue).value).toBe("0");
  });

  it("rejects a malformed address", () => {
    expect(relayBodySchema.safeParse({ ...validBody, from: "0x1234" }).success).toBe(false);
  });

  it("rejects non-hex data", () => {
    expect(relayBodySchema.safeParse({ ...validBody, data: "hello" }).success).toBe(false);
  });

  it("rejects a negative or non-integer deadline", () => {
    expect(relayBodySchema.safeParse({ ...validBody, deadline: -1 }).success).toBe(false);
    expect(relayBodySchema.safeParse({ ...validBody, deadline: 1.5 }).success).toBe(false);
  });
});

describe("json helpers", () => {
  it("turns nested bigints into strings", () => {
    expect(toJsonSafe({ a: 1n, b: [2n, { c: 3n }], d: "x" })).toEqual({ a: "1", b: ["2", { c: "3" }], d: "x" });
  });
});

describe("roles", () => {
  it("maps known ids to names and leaves unknown ids as is", () => {
    expect(roleName(ROLE_IDS.communicator)).toBe("communicator");
    expect(roleName(ROLE_IDS.admin)).toBe("admin");
    const unknown = "0x" + "11".repeat(32);
    expect(roleName(unknown as `0x${string}`)).toBe(unknown);
  });
});

describe("footprint", () => {
  it("sums gas and fees across entries", () => {
    const footprint = new Footprint();
    footprint.record({ txHash: "0x01", module: "messages", gasUsed: 100n, effectiveGasPrice: 2n });
    footprint.record({ txHash: "0x02", module: "cashTrail", gasUsed: 50n, effectiveGasPrice: 4n });
    expect(footprint.totals()).toEqual({ count: 2, totalGasUsed: 150n, totalFeeWei: 400n, totalL1GasUsed: 0n, totalL1FeeWei: 0n });
  });
});
