# contracts

Solidity contracts (Foundry): shared roles and one registry per module, deployed to Base Sepolia.

## Contents

- `src/RoleIds.sol`: the five SRC roles as bytes32 identifiers, defined once.
- `src/FaltkedjaRoles.sol`: the single AccessControl contract every module consults.
- `src/FaltkedjaModule.sol`: base contract for module registries. Role checks against FaltkedjaRoles and ERC2771 meta transactions so users never pay gas.
- `src/MessageRegistry.sol`: Verified Messages (ToR 2.1). Publish, revoke and verify message hashes.
- `src/CashTrailRegistry.sol`: Cash Trail (ToR 2.2). Distribution steps as append-only events, recipient identity off-chain.
- `src/SupplyTrailRegistry.sol`: Supply Trail (ToR 2.4). Two-step custody transfers, hand over and accept.
- `src/WhiteFlagRegistry.sol`: White Flag Register (ToR 2.3). Protection notifications with validity period and status at a given time.
- `script/Deploy.s.sol`: deploys forwarder, roles and the four registries, grants roles, writes addresses to `deployments/`.
- `deployments/base-sepolia.json`: addresses of the current Base Sepolia deployment, read by the relayer and the web app.
- `test/`: Foundry tests. `test/mocks/` holds test-only contracts, `test/utils/BaseTest.sol` the shared setup.

## Dependencies

forge-std and OpenZeppelin Contracts are git submodules under `lib/`. After cloning:

```bash
git submodule update --init --recursive
```

## Commands

```bash
forge build
```

```bash
forge test -vv
```

## Deploy

Copy `.env.example` to `.env` and fill in the deployer key, the admin address and the Basescan key. `.env` is never committed.

Dry run against a local chain (start `anvil` in another terminal first):

```bash
forge script script/Deploy.s.sol --rpc-url http://127.0.0.1:8545 --broadcast
```

Base Sepolia with source verification:

```bash
set -a; source .env; set +a; forge script script/Deploy.s.sol --rpc-url "$BASE_SEPOLIA_RPC_URL" --broadcast --verify --etherscan-api-key "$BASESCAN_API_KEY"
```

## Base Sepolia deployment (2026-09-23, SupplyTrailRegistry 2026-09-24)

| Contract | Address |
| --- | --- |
| ERC2771Forwarder | `0xE629d63296259EE2e9F5dE8271E8f53e0e9E77cb` |
| FaltkedjaRoles | `0x38350EC9637EaEe7406867FcAad231fA93507b4D` |
| MessageRegistry | `0xBc2CBd4a486589bF47530cF1bDB6b1Fa6289E6E7` |
| CashTrailRegistry | `0x9dEB0010CE05ba138b6a59d49491dd833f19e141` |
| SupplyTrailRegistry | `0x5927ea1D50b682C7De588FA0de59e5E07998B891` |
| WhiteFlagRegistry | `0xE5bb79333aaf3F88cB6BE9178d04AC77940386Fa` |

All six are source-verified on Basescan. Deployment used 10 transactions and 4,279,315 gas in total.
