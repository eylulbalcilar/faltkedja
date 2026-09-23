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
