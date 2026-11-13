import { useCallback, useEffect, useRef, useState } from 'react';
import type { StompSubscription } from '@stomp/stompjs';
import { createStompClient, subscribeJson } from '@/lib/ws';
import { clearToken, getToken, getUser } from '@/lib/auth';
import type { LiveNotification } from '@/types/api';

export interface UseLiveNotificationsOptions {
  enabled?: boolean;
  onNotification?: (n: LiveNotification) => void;
}

/**
 * Subscribes to the user's live notification queue (and the officer topic if the
 * current user is an OFFICER). Returns the latest list of notifications plus
 * helpers to mark them read.
 */
export function useLiveNotifications(options: UseLiveNotificationsOptions = {}) {
  const { enabled = true, onNotification } = options;
  const [notifications, setNotifications] = useState<LiveNotification[]>([]);
  const [connected, setConnected] = useState(false);
  const subscriptionsRef = useRef<StompSubscription[]>([]);

  const handleIncoming = useCallback(
    (n: LiveNotification) => {
      setNotifications((prev) => [n, ...prev].slice(0, 100));
      onNotification?.(n);
    },
    [onNotification],
  );

  useEffect(() => {
    if (!enabled) return;
    const token = getToken();
    if (!token) return;
    const user = getUser();

    const client = createStompClient({
      token,
      debug: import.meta.env.DEV,
      onConnect: () => {
        setConnected(true);
        if (!client) return;
        subscriptionsRef.current.push(
          subscribeJson<LiveNotification>(client, '/user/queue/notifications', handleIncoming),
        );
        if (user?.role === 'OFFICER') {
          subscriptionsRef.current.push(
            subscribeJson<LiveNotification>(client, '/topic/officers', handleIncoming),
          );
        }
        if (user?.role === 'ADMIN') {
          subscriptionsRef.current.push(
            subscribeJson<LiveNotification>(client, '/topic/admin', handleIncoming),
          );
        }
      },
      onDisconnect: () => {
        setConnected(false);
      },
      onError: (err) => {
        // eslint-disable-next-line no-console
        console.error('[live-notifications]', err);
      },
      onAuthExpired: () => {
        // WHY: stale/expired token in localStorage. Clear it and send the user to /login
        // on their current portal (either 5173 or 5174 — relative redirect preserves origin).
        clearToken();
        setConnected(false);
        if (!window.location.pathname.startsWith('/login')) {
          window.location.href = '/login';
        }
      },
    });

    // createStompClient returns null if the token is already expired at construction time.
    if (!client) return;

    client.activate();

    return () => {
      subscriptionsRef.current.forEach((s) => {
        try {
          s.unsubscribe();
        } catch {
          /* ignore */
        }
      });
      subscriptionsRef.current = [];
      void client.deactivate();
    };
  }, [enabled, handleIncoming]);

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return { notifications, unreadCount, connected, markAllRead };
}
