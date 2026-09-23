// Prototype wallet: a private key kept in the browser's local storage. The user creates
// or imports one, the SRC admin grants it a role on-chain, and from then on the browser
// signs forward requests with it. The relayer pays gas, so the key never needs funds.
// Not a production design: production would use an organisational wallet or the
// identity layer's signing keys. Documented in docs/mvp-report.md.
import { encodeFunctionData, type Abi, type Address, type Hex } from "viem";
import { generatePrivateKey, privateKeyToAccount, type PrivateKeyAccount } from "viem/accounts";
import { relayer, type RelayBody } from "./relayer";

const STORAGE_KEY = "faltkedja.wallet.key";

/// EIP-712 types of a forward request. Must match FORWARD_REQUEST_TYPES in the relayer.
export const FORWARD_REQUEST_TYPES = {
  ForwardRequest: [
    { name: "from", type: "address" },
    { name: "to", type: "address" },
    { name: "value", type: "uint256" },
    { name: "gas", type: "uint256" },
    { name: "nonce", type: "uint256" },
    { name: "deadline", type: "uint48" },
    { name: "data", type: "bytes" },
  ],
} as const;

export function loadStoredKey(): Hex | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value && /^0x[0-9a-fA-F]{64}$/.test(value) ? (value as Hex) : null;
  } catch {
    return null;
  }
}

export function storeKey(key: Hex): void {
  window.localStorage.setItem(STORAGE_KEY, key);
}

export function clearKey(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}

export function createKey(): Hex {
  return generatePrivateKey();
}

export function accountFromKey(key: Hex): PrivateKeyAccount {
  return privateKeyToAccount(key);
}

export type SignedCall = { body: RelayBody; description: string };

/// Builds and signs a forward request for one contract call. Nothing is sent here; the
/// caller shows the request to the user, gets confirmation, then posts it to the relayer.
export async function signCall(args: {
  account: PrivateKeyAccount;
  to: Address;
  abi: Abi;
  functionName: string;
  args: readonly unknown[];
  gas?: bigint;
  description: string;
}): Promise<SignedCall> {
  const [domain, nonce] = await Promise.all([relayer.domain(), relayer.nonce(args.account.address)]);
  const data = encodeFunctionData({ abi: args.abi, functionName: args.functionName, args: args.args });
  const gas = args.gas ?? 300_000n;
  const deadline = Math.floor(Date.now() / 1000) + 10 * 60;
  const message = { from: args.account.address, to: args.to, value: 0n, gas, nonce, deadline, data };
  const signature = await args.account.signTypedData({
    domain,
    types: FORWARD_REQUEST_TYPES,
    primaryType: "ForwardRequest",
    message,
  });
  return {
    description: args.description,
    body: { from: message.from, to: message.to, value: "0", gas: gas.toString(), deadline, data, signature },
  };
}
