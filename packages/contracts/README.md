# contracts

Solidity contracts (Foundry): shared roles and one registry per module, deployed to Base Sepolia.

## Contents

- `src/RoleIds.sol`: the five SRC roles as bytes32 identifiers, defined once.
- `src/FaltkedjaRoles.sol`: the single AccessControl contract every module consults.
- `src/FaltkedjaModule.sol`: base contract for module registries. Role checks against FaltkedjaRoles and ERC2771 meta transactions so users never pay gas.
- `test/`: Foundry tests. `test/mocks/` holds test-only contracts.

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
