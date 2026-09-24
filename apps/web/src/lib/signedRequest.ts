// Browser side of an off-chain admin write: sign the payload with the session key and
// post it. No gas, no transaction; the server checks the signature and the on-chain role.
import type { PrivateKeyAccount } from "viem/accounts";
import { RelayerError } from "./relayer";
import { signedMessage, type SignedRequest } from "./signedMessage";

export async function postSigned<T, R = unknown>(path: string, payload: T, account: PrivateKeyAccount): Promise<R> {
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = await account.signMessage({ message: signedMessage(payload, account.address, timestamp) });
  const body: SignedRequest<T> = { payload, address: account.address, timestamp, signature };
  const res = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const json = (await res.json()) as R & { error?: string };
  if (!res.ok) throw new RelayerError(res.status, json.error ?? `request failed with ${res.status}`);
  return json;
}

export async function getJson<R>(path: string): Promise<R> {
  const res = await fetch(path);
  const json = (await res.json()) as R & { error?: string };
  if (!res.ok) throw new RelayerError(res.status, json.error ?? `request failed with ${res.status}`);
  return json;
}
