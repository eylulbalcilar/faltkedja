// Minimal HTTP client for the Neuro Agent API. It knows three things the API needs on
// every call: the Referer header, the JWT from login, and how to sign the login request.
// Everything else is a POST with a JSON body to https://<host>/Agent/<resource>.
import { freshNonce, hmacBase64, joinMessage } from "../crypto.js";

export type NeuroClientOptions = {
  host: string;
  referer: string;
  userName: string;
  password: string;
  /// Session length requested at login, in seconds. The API caps it; 3600 is the documented example.
  sessionSeconds?: number;
  /// Injectable for tests. Defaults to the global fetch.
  fetchImpl?: typeof fetch;
};

/// Thrown for any non-2xx answer, with the status and the body text for diagnosis.
export class NeuroError extends Error {
  constructor(
    public readonly status: number,
    public readonly resource: string,
    body: string,
  ) {
    super(`Neuro ${resource} failed with ${status}: ${body.slice(0, 300)}`);
  }
}

export class NeuroClient {
  private readonly fetchImpl: typeof fetch;
  private session: { jwt: string; expires: number } | null = null;

  constructor(private readonly options: NeuroClientOptions) {
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  get host(): string {
    return this.options.host;
  }

  get userName(): string {
    return this.options.userName;
  }

  /// Signs and sends Account/Login, keeping the JWT for later calls.
  /// message = userName:host:nonce, HMAC key = account password.
  async login(): Promise<void> {
    const nonce = freshNonce();
    const signature = hmacBase64(this.options.password, joinMessage(this.options.userName, this.options.host, nonce));
    const result = await this.post<{ jwt: string; expires: number }>(
      "Account/Login",
      { userName: this.options.userName, nonce, signature, seconds: this.options.sessionSeconds ?? 3600 },
      { auth: false },
    );
    this.session = { jwt: result.jwt, expires: result.expires };
  }

  /// Authenticated POST. Logs in first when there is no session or it is about to expire.
  async call<T>(resource: string, body: Record<string, unknown> = {}): Promise<T> {
    if (!this.session || this.session.expires - 30 < Math.floor(Date.now() / 1000)) {
      await this.login();
    }
    return this.post<T>(resource, body, { auth: true });
  }

  /// Raw POST to /Agent/<resource>. `auth` adds the bearer token.
  async post<T>(resource: string, body: Record<string, unknown>, opts: { auth: boolean }): Promise<T> {
    const headers: Record<string, string> = {
      Referer: this.options.referer,
      Accept: "application/json",
      "Content-Type": "application/json",
    };
    if (opts.auth) {
      if (!this.session) throw new Error("not logged in");
      headers.Authorization = `Bearer ${this.session.jwt}`;
    }
    const response = await this.fetchImpl(`https://${this.options.host}/Agent/${resource}`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
    const text = await response.text();
    if (!response.ok) throw new NeuroError(response.status, resource, text);
    return (text ? JSON.parse(text) : {}) as T;
  }
}
