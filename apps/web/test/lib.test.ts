// Logic tests for the web app libraries: short codes, role reading and the browser
// signing flow (signature checked with viem against the same EIP-712 domain).
import { describe, expect, it, vi } from "vitest";
import { keccak256, stringToHex, verifyTypedData, type Hex } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { normaliseShortCode, shortCode } from "@/lib/shortcode";
import { ALL_ROLES, ROLE_IDS, hasAnyRole, readRoles } from "@/lib/roles";
import { FORWARD_REQUEST_TYPES, signCall } from "@/lib/wallet";

describe("shortCode", () => {
  const hash = keccak256(stringToHex("Evacuate to the school on Storgatan."));

  it("is 8 Crockford base32 characters with a dash, derived from the hash", () => {
    const code = shortCode(hash);
    expect(code).toMatch(/^[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/);
    expect(shortCode(hash)).toBe(code);
    expect(shortCode(keccak256(stringToHex("other")))).not.toBe(code);
  });

  it("normalises typed input the way people write it", () => {
    expect(normaliseShortCode("k7q2 m9xa")).toBe("K7Q2-M9XA");
    expect(normaliseShortCode("o1il-abcd")).toBe("0111-ABCD");
  });
});

describe("roles", () => {
  it("has five distinct ids and admin is the zero role", () => {
    expect(new Set(Object.values(ROLE_IDS)).size).toBe(5);
    expect(ROLE_IDS.admin).toBe(`0x${"00".repeat(32)}`);
  });

  it("reads held roles through the injected reader", async () => {
    const read = vi.fn(async ({ role }: { role: Hex }) => role === ROLE_IDS.communicator || role === ROLE_IDS.admin);
    const held = await readRoles(read, "0x0000000000000000000000000000000000000001");
    expect(held).toEqual(["admin", "communicator"]);
    expect(read).toHaveBeenCalledTimes(ALL_ROLES.length);
  });

  it("gates on any of the required roles", () => {
    expect(hasAnyRole(["logistics"], ["logistics", "partnerSociety"])).toBe(true);
    expect(hasAnyRole(["programme"], ["logistics", "partnerSociety"])).toBe(false);
  });
});

describe("signCall", () => {
  it("produces a forward request the forwarder domain verifies", async () => {
    const domain = {
      name: "Faltkedja",
      version: "1",
      chainId: 84532,
      verifyingContract: "0xE629d63296259EE2e9F5dE8271E8f53e0e9E77cb" as const,
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const body = url.endsWith("relay/domain") ? domain : { nonce: "7" };
        return new Response(JSON.stringify(body), { status: 200 });
      }),
    );

    const account = privateKeyToAccount(generatePrivateKey());
    const abi = [{ type: "function", name: "publish", stateMutability: "nonpayable", inputs: [{ name: "h", type: "bytes32" }], outputs: [] }] as const;
    const hash = keccak256(stringToHex("msg"));
    const { body, description } = await signCall({
      account,
      to: "0xBc2CBd4a486589bF47530cF1bDB6b1Fa6289E6E7",
      abi,
      functionName: "publish",
      args: [hash],
      description: "Publish message",
    });

    expect(description).toBe("Publish message");
    expect(body.from).toBe(account.address);
    expect(body.value).toBe("0");
    const valid = await verifyTypedData({
      address: account.address,
      domain,
      types: FORWARD_REQUEST_TYPES,
      primaryType: "ForwardRequest",
      message: {
        from: body.from,
        to: body.to,
        value: 0n,
        gas: BigInt(body.gas),
        nonce: 7n,
        deadline: body.deadline,
        data: body.data,
      },
      signature: body.signature,
    });
    expect(valid).toBe(true);
    vi.unstubAllGlobals();
  });
});

describe("messageHash and verifier input", async () => {
  const { messageHash, canonicalMessage } = await import("@/lib/messageHash");
  const { classifyVerifyInput, formatChainTime } = await import("@/lib/verifyInput");

  it("matches the vector shared with the relayer", () => {
    const text = "  Evacuate to the school on Storgatan.\r\nWater at the church.  ";
    expect(canonicalMessage(text)).toBe("Evacuate to the school on Storgatan.\nWater at the church.");
    expect(messageHash(text)).toBe("0x16a5f154319ef63408c0046fbee3506f08d4646ae231dbc5fa43b6d199817fdf");
  });

  it("tells a hash, a short code and text apart", () => {
    const hash = "0x" + "ab".repeat(32);
    expect(classifyVerifyInput(hash)).toEqual({ kind: "hash", hash });
    expect(classifyVerifyInput(" k7q2 m9xa ")).toEqual({ kind: "code", code: "K7Q2-M9XA" });
    expect(classifyVerifyInput("Water at the church.")).toMatchObject({ kind: "text", hash: messageHash("Water at the church.") });
    expect(classifyVerifyInput("   ")).toBeNull();
  });

  it("formats chain times and treats zero as empty", () => {
    expect(formatChainTime("0")).toBe("");
    expect(formatChainTime("1790000000")).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC$/);
  });
});

describe("cash helpers", async () => {
  const { formatAmount, STEP_ENUM } = await import("@/lib/cashApi");

  it("formats minor units with two decimals and maps step types to the contract enum", () => {
    expect(formatAmount("250050", "SEK")).toBe("2500.50 SEK");
    expect(formatAmount("5", "EUR")).toBe("0.05 EUR");
    expect(STEP_ENUM).toEqual({ allocation: 0, financial_service_provider: 1, partner: 2, recipient: 3 });
  });
});

describe("white flag helpers", async () => {
  const { toUnixSeconds, ENTITY_ENUM } = await import("@/lib/whiteflagApi");

  it("turns a datetime-local value into unix seconds and empty into open-ended", () => {
    expect(toUnixSeconds("")).toBe("0");
    expect(toUnixSeconds("2026-09-23T12:00")).toBe(String(Math.floor(new Date("2026-09-23T12:00").getTime() / 1000)));
    expect(toUnixSeconds("nonsense")).toBe("0");
    expect(ENTITY_ENUM).toEqual({ site: 0, team: 1, convoy: 2 });
  });
});
