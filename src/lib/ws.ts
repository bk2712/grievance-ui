import { Client, type IMessage, type StompConfig, type StompSubscription } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { isTokenExpired } from '@/utils/jwt';

/**
 * STOMP-over-SockJS client for live backend notifications.
 *
 * Backend endpoint: VITE_WS_URL (HTTP URL — SockJS handshakes over HTTP first, then upgrades).
 * Auth: Bearer token passed as a CONNECT header — backend's JwtChannelInterceptor reads it.
 */

export interface StompClientOptions {
  token: string | null;
  debug?: boolean;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onError?: (error: Error) => void;
  /** Called when authentication fails or the token is expired — callers typically clear auth + redirect. */
  onAuthExpired?: () => void;
}

/**
 * Build a configured STOMP Client wired to SockJS. Caller must call `.activate()`.
 *
 * Returns `null` if the token is missing or already expired — in that case the caller
 * should NOT attempt to connect (otherwise the client enters a tight SockJS reconnect
 * loop against the backend which keeps rejecting with "JWT expired"). We also call
 * `onAuthExpired` so the caller can clear auth state and route to /login.
 */
export function createStompClient(options: StompClientOptions): Client | null {
  if (!options.token || isTokenExpired(options.token)) {
    options.onAuthExpired?.();
    return null;
  }

  const sockUrl = import.meta.env.VITE_WS_URL ?? 'http://localhost:8080/ws';

  const connectHeaders: Record<string, string> = {
    Authorization: `Bearer ${options.token}`,
  };

  // WHY: once the server has rejected CONNECT for auth, no retry will fix it. Track that
  // state so the client stops reconnecting (SockJS otherwise retries fast, producing the
  // "JWT expired X ms ago" log flood).
  let authFailed = false;
  let client: Client | null = null;

  const config: StompConfig = {
    webSocketFactory: () => new SockJS(sockUrl),
    connectHeaders,
    reconnectDelay: 10_000,
    heartbeatIncoming: 15_000,
    heartbeatOutgoing: 15_000,
    debug: options.debug
      ? (msg: string) => {
          // eslint-disable-next-line no-console
          console.debug('[stomp]', msg);
        }
      : () => {},
    onConnect: () => {
      options.onConnect?.();
    },
    onDisconnect: () => {
      options.onDisconnect?.();
    },
    onStompError: (frame) => {
      const msg = frame.headers['message'] ?? 'STOMP error';
      // WHY: backend sends an ERROR frame when auth fails. Shut the client down so SockJS
      // stops its retry loop, and let the caller clear auth state.
      if (/auth|unauthorized|jwt|expired/i.test(msg)) {
        authFailed = true;
        void client?.deactivate();
        options.onAuthExpired?.();
      } else {
        options.onError?.(new Error(msg));
      }
    },
    onWebSocketError: (evt) => {
      options.onError?.(new Error(`WebSocket error: ${String((evt as Event).type)}`));
    },
    // WHY: hook into reconnect — if auth has already been declared bad, cancel the attempt.
    beforeConnect: async () => {
      if (authFailed || isTokenExpired(options.token)) {
        authFailed = true;
        void client?.deactivate();
        options.onAuthExpired?.();
      }
    },
  };

  client = new Client(config);
  return client;
}

/**
 * Convenience: subscribe to a destination with JSON parsing.
 */
export function subscribeJson<T>(
  client: Client,
  destination: string,
  onMessage: (payload: T, frame: IMessage) => void,
): StompSubscription {
  return client.subscribe(destination, (frame: IMessage) => {
    try {
      const payload = JSON.parse(frame.body) as T;
      onMessage(payload, frame);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('[stomp] failed to parse message body', err, frame.body);
    }
  });
}
