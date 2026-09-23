// The provider interface every part of the platform talks to when it needs an identity,
// a legally binding signature or protected storage for personal data. Two implementations
// exist: the Neuro sandbox and a local mock. Modules never import a provider directly;
// they receive an IdentityProvider so the platform runs the same with either.
//
// What stays where: the ledger (Base Sepolia) holds wallet addresses and hashes only.
// Legal identities, signatures over documents and any personal data live here, off-chain.

export type ProviderName = "mock" | "neuro";

/// Review state of a legal identity, normalised across providers.
export type IdentityState = "created" | "approved" | "rejected" | "obsoleted" | "compromised" | "unknown";

/// Public key of an identity, as published by the provider. `algorithm` is the curve or
/// scheme name (for Neuro sandbox identities: ed448), `base64` the raw public key.
export type IdentityPublicKey = { algorithm: string; base64: string };

/// A legal identity as the provider reports it. `properties` holds the claims the
/// identity was issued with (for a sandbox test identity these are fictional names).
export type LegalIdentity = {
  id: string;
  state: IdentityState;
  provider: ProviderName;
  properties: Record<string, string>;
  publicKey?: IdentityPublicKey;
  validFrom?: string;
  validTo?: string;
};

/// The account the platform itself is logged in as, with its identities.
export type AccountInfo = {
  userName: string;
  identities: LegalIdentity[];
};

/// A signature made with a legal identity. Enough for a verifier to know which identity
/// and key signed, and with which algorithm.
export type IdentitySignature = {
  provider: ProviderName;
  legalId: string;
  keyId: string;
  algorithm: { localName: string; namespace: string };
  signatureBase64: string;
};

/// A record kept in protected storage. Tags are name and value pairs; the provider
/// returns an opaque id that the platform stores instead of the data itself.
export type PrivateRecord = {
  id: string;
  type: string;
  tags: Record<string, string>;
};

export interface IdentityProvider {
  readonly name: ProviderName;

  /// The platform's own account and its legal identities.
  whoAmI(): Promise<AccountInfo>;

  /// One identity by id, or null when not found or not accessible.
  getIdentity(legalId: string): Promise<LegalIdentity | null>;

  /// Signs bytes with the platform's legal identity and signing key.
  signData(data: Uint8Array): Promise<IdentitySignature>;

  /// Stores personal or sensitive data off-chain and returns an opaque id.
  storePrivate(type: string, tags: Record<string, string>): Promise<{ id: string }>;

  /// Loads a record stored earlier by this account, or null when not found.
  loadPrivate(id: string): Promise<PrivateRecord | null>;
}
