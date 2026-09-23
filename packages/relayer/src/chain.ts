// Creates the viem clients the relayer uses: a public client for reads and simulations,
// and a wallet client bound to the relayer's own key for sending transactions.
import { createPublicClient, createWalletClient, http, type Chain, type PublicClient, type WalletClient } from "viem";
import { privateKeyToAccount, type PrivateKeyAccount } from "viem/accounts";
import { baseSepolia, foundry } from "viem/chains";
import type { Config } from "./config.js";

export type Clients = {
  publicClient: PublicClient;
  walletClient: WalletClient;
  account: PrivateKeyAccount;
};

/// Picks the chain definition by id. Base Sepolia is the target; foundry (anvil) is used
/// by the integration tests. Any other id is refused so the relayer cannot be pointed at
/// a network the prototype was not meant for.
export function createClients(config: Config): Clients {
  // Typed as the generic Chain on purpose: Base Sepolia's chain definition carries
  // OP Stack specific transaction types that the plain PublicClient type does not.
  const chain: Chain | null =
    config.chainId === baseSepolia.id ? baseSepolia : config.chainId === foundry.id ? foundry : null;
  if (!chain) throw new Error(`unsupported chain id ${config.chainId}`);

  const transport = http(config.rpcUrl);
  const account = privateKeyToAccount(config.relayerKey);
  return {
    publicClient: createPublicClient({ chain, transport }),
    walletClient: createWalletClient({ account, chain, transport }),
    account,
  };
}
