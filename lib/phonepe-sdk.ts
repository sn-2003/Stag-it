// ---------------------------------------------------------------------------
// Local replacement for 'pg-sdk-node' PhonePe Payment Gateway SDK.
//
// The original package is hosted on PhonePe's private npm registry and
// cannot be resolved during Vercel / cloud builds.  This module re‑implements
// the exact same REST API calls (OAuth2, pay, order status, callback
// validation) using the native `fetch` API so no external dependency is
// required.
//
// Exported classes / types match the original SDK surface:
//   - Env
//   - StandardCheckoutClient  (singleton via getInstance)
//   - StandardCheckoutPayRequest (builder pattern)
//   - StandardCheckoutPayResponse
//   - OrderStatusResponse
//   - CallbackResponse
//   - CreateSdkOrderRequest
//   - PaymentFlow, PaymentFlowType
// ---------------------------------------------------------------------------

import { createHash } from 'crypto';

// ───────────────────────────────────────────────────────────────────────────
// Env
// ───────────────────────────────────────────────────────────────────────────
export enum Env {
  SANDBOX = 'SANDBOX',
  PRODUCTION = 'PRODUCTION',
}

// ───────────────────────────────────────────────────────────────────────────
// Payment Flow types (minimal – we only need PG_CHECKOUT for standard checkout)
// ───────────────────────────────────────────────────────────────────────────
export enum PaymentFlowType {
  PG_CHECKOUT = 'PG_CHECKOUT',
}
export class PaymentFlow {
  readonly type: PaymentFlowType;
  constructor(paymentFlowType: PaymentFlowType) {
    this.type = paymentFlowType;
  }
}

// ───────────────────────────────────────────────────────────────────────────
// StandardCheckoutPayRequest (builder pattern)
// ───────────────────────────────────────────────────────────────────────────
export class StandardCheckoutPayRequest {
  merchantOrderId: string;
  amount: number;
  paymentFlow: PaymentFlow;
  metaInfo?: Record<string, unknown>;
  expireAfter?: number;
  disablePaymentRetry?: boolean;
  redirectUrl?: string;
  message?: string;

  private constructor(builder: StandardCheckoutPayRequestBuilder) {
    this.merchantOrderId = builder['_merchantOrderId'];
    this.amount = builder['_amount'];
    this.paymentFlow = new PaymentFlow(PaymentFlowType.PG_CHECKOUT);
    this.metaInfo = builder['_metaInfo'];
    this.redirectUrl = builder['_redirectUrl'];
    this.message = builder['_message'];
    this.expireAfter = builder['_expireAfter'];
    this.disablePaymentRetry = builder['_disablePaymentRetry'];
  }

  static builder(): StandardCheckoutPayRequestBuilder {
    return new StandardCheckoutPayRequestBuilder();
  }
}

export class StandardCheckoutPayRequestBuilder {
  _merchantOrderId = '';
  _amount = 0;
  _metaInfo?: Record<string, unknown>;
  _redirectUrl?: string;
  _message?: string;
  _expireAfter?: number;
  _disablePaymentRetry?: boolean;

  merchantOrderId = (v: string) => {
    this._merchantOrderId = v;
    return this;
  };
  amount = (v: number) => {
    this._amount = v;
    return this;
  };
  metaInfo = (v: Record<string, unknown>) => {
    this._metaInfo = v;
    return this;
  };
  redirectUrl = (v: string) => {
    this._redirectUrl = v;
    return this;
  };
  message = (v: string) => {
    this._message = v;
    return this;
  };
  expireAfter = (v: number) => {
    this._expireAfter = v;
    return this;
  };
  disablePaymentRetry = (v: boolean) => {
    this._disablePaymentRetry = v;
    return this;
  };
  build = () => new StandardCheckoutPayRequest(this);
}

// ───────────────────────────────────────────────────────────────────────────
// CreateSdkOrderRequest (builder pattern – only StandardCheckoutBuilder used)
// ───────────────────────────────────────────────────────────────────────────
export class CreateSdkOrderRequest {
  merchantOrderId: string;
  amount: number;
  paymentFlow: PaymentFlow;
  metaInfo?: Record<string, unknown>;
  expireAfter?: number;
  disablePaymentRetry?: boolean;
  redirectUrl?: string;
  message?: string;

  private constructor(builder: StandardCheckoutBuilder) {
    this.merchantOrderId = builder['_merchantOrderId'];
    this.amount = builder['_amount'];
    this.paymentFlow = new PaymentFlow(PaymentFlowType.PG_CHECKOUT);
    this.metaInfo = builder['_metaInfo'];
    this.redirectUrl = builder['_redirectUrl'];
    this.message = builder['_message'];
    this.expireAfter = builder['_expireAfter'];
    this.disablePaymentRetry = builder['_disablePaymentRetry'];
  }

  static StandardCheckoutBuilder = () => new StandardCheckoutBuilder();
}

class StandardCheckoutBuilder {
  _merchantOrderId = '';
  _amount = 0;
  _metaInfo?: Record<string, unknown>;
  _redirectUrl?: string;
  _message?: string;
  _expireAfter?: number;
  _disablePaymentRetry?: boolean;

  merchantOrderId = (v: string) => {
    this._merchantOrderId = v;
    return this;
  };
  amount = (v: number) => {
    this._amount = v;
    return this;
  };
  metaInfo = (v: Record<string, unknown>) => {
    this._metaInfo = v;
    return this;
  };
  redirectUrl = (v: string) => {
    this._redirectUrl = v;
    return this;
  };
  message = (v: string) => {
    this._message = v;
    return this;
  };
  expireAfter = (v: number) => {
    this._expireAfter = v;
    return this;
  };
  disablePaymentRetry = (v: boolean) => {
    this._disablePaymentRetry = v;
    return this;
  };
  build = () => new CreateSdkOrderRequest(this);
}

// ───────────────────────────────────────────────────────────────────────────
// Response types
// ───────────────────────────────────────────────────────────────────────────
export interface StandardCheckoutPayResponse {
  orderId: string;
  state: string;
  expireAt: number;
  redirectUrl: string;
}

export interface OrderStatusResponse {
  merchantOrderId?: string;
  merchantId?: string;
  orderId: string;
  state: string;
  amount: number;
  payableAmount?: number;
  feeAmount?: number;
  expireAt: number;
  errorCode?: string;
  detailedErrorCode?: string;
  metaInfo?: Record<string, unknown>;
  paymentDetails: Array<Record<string, unknown>>;
}

export interface CallbackData {
  [key: string]: unknown;
}

export interface CallbackResponsePayload {
  [key: string]: unknown;
}

export interface CallbackResponse {
  type: string;
  payload: CallbackResponsePayload;
}

// ───────────────────────────────────────────────────────────────────────────
// Configuration / URLs
// ───────────────────────────────────────────────────────────────────────────
const BASE_URLS: Record<string, { pgHostUrl: string; oAuthHostUrl: string }> = {
  [Env.SANDBOX]: {
    pgHostUrl: 'https://api-preprod.phonepe.com/apis/pg-sandbox',
    oAuthHostUrl: 'https://api-preprod.phonepe.com/apis/pg-sandbox',
  },
  [Env.PRODUCTION]: {
    pgHostUrl: 'https://api.phonepe.com/apis/pg',
    oAuthHostUrl: 'https://api.phonepe.com/apis/identity-manager',
  },
};

const OAUTH_GRANT_TYPE = 'client_credentials';
const OAUTH_TOKEN_PATH = '/v1/oauth/token';
const PAY_API_PATH = '/checkout/v2/pay';
const ORDER_STATUS_API_PATH = '/checkout/v2/order/{ORDER_ID}/status';
const SDK_HEADERS: Record<string, string> = {
  'x-source': 'API',
  'x-source-version': 'V2',
  'x-source-platform': 'BACKEND_NODE_SDK',
  'x-source-platform-version': '2.0.1',
};

// ───────────────────────────────────────────────────────────────────────────
// Token cache
// ───────────────────────────────────────────────────────────────────────────
interface CachedToken {
  accessToken: string;
  tokenType: string;
  issuedAt: number; // epoch seconds
  expiresAt: number; // epoch seconds
}

// ───────────────────────────────────────────────────────────────────────────
// StandardCheckoutClient – the main class
// ───────────────────────────────────────────────────────────────────────────
export class StandardCheckoutClient {
  private static _instance: StandardCheckoutClient | null = null;
  private static _instanceKey: string | null = null;

  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly clientVersion: number;
  private readonly env: Env;
  private readonly pgBaseUrl: string;
  private readonly oauthBaseUrl: string;

  private token: CachedToken | null = null;

  private constructor(
    clientId: string,
    clientSecret: string,
    clientVersion: number,
    env: Env,
  ) {
    this.clientId = clientId;
    this.clientSecret = clientSecret;
    this.clientVersion = clientVersion;
    this.env = env;

    const urls = BASE_URLS[env] ?? BASE_URLS[Env.SANDBOX];
    this.pgBaseUrl = urls.pgHostUrl;
    this.oauthBaseUrl = urls.oAuthHostUrl;
  }

  // ── Singleton factory ─────────────────────────────────────────────────
  static getInstance(
    clientId: string,
    clientSecret: string,
    clientVersion: number,
    env: Env,
    _shouldPublishEvents?: boolean,
  ): StandardCheckoutClient {
    const key = `${clientId}:${clientSecret}:${clientVersion}:${env}`;
    if (!StandardCheckoutClient._instance || StandardCheckoutClient._instanceKey !== key) {
      StandardCheckoutClient._instance = new StandardCheckoutClient(
        clientId,
        clientSecret,
        clientVersion,
        env,
      );
      StandardCheckoutClient._instanceKey = key;
    }
    return StandardCheckoutClient._instance;
  }

  // ── OAuth token management ────────────────────────────────────────────

  private async getValidToken(): Promise<string> {
    if (this.token && this.isTokenValid()) {
      return `${this.token.tokenType} ${this.token.accessToken}`;
    }
    await this.fetchToken();
    return `${this.token!.tokenType} ${this.token!.accessToken}`;
  }

  private isTokenValid(): boolean {
    if (!this.token) return false;
    const now = Math.floor(Date.now() / 1000);
    // Refresh when half the token lifetime has passed
    const halfLife = this.token.issuedAt + (this.token.expiresAt - this.token.issuedAt) / 2;
    return now < halfLife;
  }

  private async fetchToken(): Promise<void> {
    const body = new URLSearchParams({
      client_id: this.clientId,
      client_secret: this.clientSecret,
      client_version: String(this.clientVersion),
      grant_type: OAUTH_GRANT_TYPE,
    });

    const res = await fetch(`${this.oauthBaseUrl}${OAUTH_TOKEN_PATH}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: body.toString(),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(
        `PhonePe OAuth failed [${res.status}]: ${text.slice(0, 200)}`,
      );
    }

    const json: Record<string, unknown> = await res.json();
    const now = Math.floor(Date.now() / 1000);
    const expiresIn = Number(json.expires_in ?? 1800);

    this.token = {
      accessToken: String(json.access_token ?? ''),
      tokenType: String(json.token_type ?? 'Bearer'),
      issuedAt: now,
      expiresAt: now + expiresIn,
    };
  }

  // ── Generic HTTP helper (adds auth + SDK headers) ─────────────────────

  private async apiFetch<T>(
    method: string,
    path: string,
    bodyData?: unknown,
    queryParams?: Record<string, string>,
  ): Promise<T> {
    const token = await this.getValidToken();
    const url = new URL(`${this.pgBaseUrl}${path}`);
    if (queryParams) {
      Object.entries(queryParams).forEach(([k, v]) =>
        url.searchParams.set(k, v),
      );
    }

    const headers: Record<string, string> = {
      ...SDK_HEADERS,
      Authorization: token,
      'Content-Type': 'application/json',
    };

    const res = await fetch(url.toString(), {
      method,
      headers,
      body: bodyData ? JSON.stringify(bodyData) : undefined,
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(
        `PhonePe API error [${res.status}] ${method} ${path}: ${text.slice(0, 300)}`,
      );
    }

    const json: Record<string, unknown> = await res.json();
    // Map snake_case PhonePe response to our camelCase interfaces
    return this.mapResponse<T>(json);
  }

  // Simple snake_case → camelCase mapper for known fields
  private mapResponse<T>(json: Record<string, unknown>): T {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(json)) {
      const camelKey = key.replace(/_([a-z])/g, (_m, c: string) =>
        c.toUpperCase(),
      );
      result[camelKey] = value;
    }
    return result as T;
  }

  // ── pay ───────────────────────────────────────────────────────────────

  async pay(
    payRequest: StandardCheckoutPayRequest,
  ): Promise<StandardCheckoutPayResponse> {
    const payload: Record<string, unknown> = {
      merchantOrderId: payRequest.merchantOrderId,
      amount: payRequest.amount,
      paymentFlow: {
        type: PaymentFlowType.PG_CHECKOUT,
      },
    };
    if (payRequest.redirectUrl) {
      payload.redirectUrl = payRequest.redirectUrl;
    }
    if (payRequest.message) payload.message = payRequest.message;
    if (payRequest.metaInfo) payload.metaInfo = payRequest.metaInfo;
    if (payRequest.expireAfter !== undefined) payload.expireAfter = payRequest.expireAfter;
    if (payRequest.disablePaymentRetry !== undefined) {
      payload.disablePaymentRetry = payRequest.disablePaymentRetry;
    }

    return this.apiFetch<StandardCheckoutPayResponse>(
      'POST',
      PAY_API_PATH,
      payload,
    );
  }

  // ── getOrderStatus ────────────────────────────────────────────────────

  async getOrderStatus(
    merchantOrderId: string,
    details = false,
  ): Promise<OrderStatusResponse> {
    const path = ORDER_STATUS_API_PATH.replace(
      '{ORDER_ID}',
      encodeURIComponent(merchantOrderId),
    );
    const params: Record<string, string> = {};
    if (details) params.details = 'true';
    return this.apiFetch<OrderStatusResponse>('GET', path, undefined, params);
  }

  // ── validateCallback ──────────────────────────────────────────────────

  validateCallback(
    username: string,
    password: string,
    authorization: string,
    responseBody: string,
  ): CallbackResponse {
    // The original SDK computes SHA256(username+password) and compares with authorization
    const sha256 = createHash('sha256')
      .update(`${username}:${password}`)
      .digest('hex');
    if (sha256 !== authorization) {
      throw new Error(`PhonePe callback validation failed: hash mismatch`);
    }
    const parsed = JSON.parse(responseBody);
    return {
      type: String(parsed.type ?? ''),
      payload: (parsed.payload ?? parsed) as CallbackResponsePayload,
    };
  }

  // ── Unused / stub methods (for interface compat) ──────────────────────

  async refund(_refundRequest: unknown): Promise<unknown> {
    throw new Error('refund not implemented in local SDK shim');
  }
  async getRefundStatus(_refundId: string): Promise<unknown> {
    throw new Error('getRefundStatus not implemented in local SDK shim');
  }
  async getTransactionStatus(_transactionId: string): Promise<unknown> {
    throw new Error('getTransactionStatus not implemented in local SDK shim');
  }
  async createSdkOrder(_sdkRequest: CreateSdkOrderRequest): Promise<unknown> {
    throw new Error('createSdkOrder not implemented in local SDK shim');
  }
  prepareHeaders(): Record<string, string> {
    return { ...SDK_HEADERS };
  }
}

