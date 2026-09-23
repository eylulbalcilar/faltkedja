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
