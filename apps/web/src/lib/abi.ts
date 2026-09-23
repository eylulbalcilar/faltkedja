// Minimal ABIs for the calls the browser encodes. Only write functions are needed here;
// reads go through the relayer's public endpoints.
export const messageRegistryAbi = [
  {
    type: "function",
    name: "publish",
    stateMutability: "nonpayable",
    inputs: [{ name: "contentHash", type: "bytes32" }],
    outputs: [],
  },
  {
    type: "function",
    name: "revoke",
    stateMutability: "nonpayable",
    inputs: [{ name: "contentHash", type: "bytes32" }],
    outputs: [],
  },
] as const;

export const cashTrailRegistryAbi = [
  {
    type: "function",
    name: "openDistribution",
    stateMutability: "nonpayable",
    inputs: [
      { name: "distributionId", type: "bytes32" },
      { name: "allocationHash", type: "bytes32" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "recordStep",
    stateMutability: "nonpayable",
    inputs: [
      { name: "distributionId", type: "bytes32" },
      { name: "stepType", type: "uint8" },
      { name: "payloadHash", type: "bytes32" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [],
  },
] as const;

export const supplyTrailRegistryAbi = [
  {
    type: "function",
    name: "registerItem",
    stateMutability: "nonpayable",
    inputs: [
      { name: "itemId", type: "bytes32" },
      { name: "descriptionHash", type: "bytes32" },
      { name: "quantity", type: "uint256" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "handOver",
    stateMutability: "nonpayable",
    inputs: [
      { name: "itemId", type: "bytes32" },
      { name: "to", type: "address" },
      { name: "locationHash", type: "bytes32" },
    ],
    outputs: [],
  },
  { type: "function", name: "accept", stateMutability: "nonpayable", inputs: [{ name: "itemId", type: "bytes32" }], outputs: [] },
  { type: "function", name: "cancelHandOver", stateMutability: "nonpayable", inputs: [{ name: "itemId", type: "bytes32" }], outputs: [] },
] as const;

export const whiteFlagRegistryAbi = [
  {
    type: "function",
    name: "register",
    stateMutability: "nonpayable",
    inputs: [
      { name: "notificationId", type: "bytes32" },
      { name: "entityType", type: "uint8" },
      { name: "entityId", type: "bytes32" },
      { name: "protectionHash", type: "bytes32" },
      { name: "externalRef", type: "bytes32" },
      { name: "validFrom", type: "uint64" },
      { name: "validUntil", type: "uint64" },
    ],
    outputs: [],
  },
  { type: "function", name: "withdraw", stateMutability: "nonpayable", inputs: [{ name: "notificationId", type: "bytes32" }], outputs: [] },
] as const;
