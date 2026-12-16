import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { CLIP_PAGE_HTML } from './clip-page';

export type ClipStatus = 'booting' | 'loading' | 'ready' | 'error';

export type ClipApi = {
  status: ClipStatus;
  /** Download progress for the model files (0..100), by file. */
  progress: Record<string, number>;
  error: string | null;
  embedImages: (dataUrls: string[], onPartial?: (done: number, total: number) => void) => Promise<number[][]>;
  reload: () => void;
};

const ClipContext = createContext<ClipApi | null>(null);

type Pending = {
  resolve: (v: number[][]) => void;
  reject: (e: Error) => void;
  onPartial?: (done: number, total: number) => void;
};

export function ClipProvider({ children }: { children: React.ReactNode }) {
  const webview = useRef<WebView<object>>(null);
  const pending = useRef(new Map<string, Pending>());
  const seq = useRef(0);
  const [status, setStatus] = useState<ClipStatus>('booting');
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const readyResolvers = useRef<(() => void)[]>([]);
  const readyRef = useRef(false);

  const waitReady = useCallback(
    () =>
      new Promise<void>((resolve) => {
        if (readyRef.current) resolve();
        else readyResolvers.current.push(resolve);
      }),
    []
  );

  const onMessage = useCallback((e: WebViewMessageEvent) => {
    let msg: any;
    try {
      msg = JSON.parse(e.nativeEvent.data);
    } catch {
      return;
    }
    switch (msg.type) {
      case 'status':
        if (msg.stage === 'ready') {
          readyRef.current = true;
          setStatus('ready');
          readyResolvers.current.splice(0).forEach((r) => r());
        } else {
          setStatus('loading');
        }
        break;
      case 'progress':
        setProgress((p) => (p[msg.file] === msg.pct ? p : { ...p, [msg.file]: msg.pct }));
        break;
      case 'partial': {
        const p = pending.current.get(msg.id);
        p?.onPartial?.(msg.index, msg.total);
        break;
      }
      case 'ok': {
        const p = pending.current.get(msg.id);
        if (p) {
          pending.current.delete(msg.id);
          p.resolve(msg.embeddings);
        }
        break;
      }
      case 'error': {
        if (msg.id) {
          const p = pending.current.get(msg.id);
          if (p) {
            pending.current.delete(msg.id);
            p.reject(new Error(msg.message));
          }
        } else {
          setError(msg.message);
          if (!readyRef.current) setStatus('error');
        }
        break;
      }
    }
  }, []);

  const send = useCallback(
    async (payload: Record<string, unknown>, onPartial?: Pending['onPartial']) => {
      await waitReady();
      const id = `r${++seq.current}`;
      const result = new Promise<number[][]>((resolve, reject) => {
        pending.current.set(id, { resolve, reject, onPartial });
        setTimeout(() => {
          if (pending.current.has(id)) {
            pending.current.delete(id);
            reject(new Error('Vision model timed out'));
          }
        }, 240_000);
      });
      webview.current?.postMessage(JSON.stringify({ id, ...payload }));
      return result;
    },
    [waitReady]
  );

  // The OS killed the WebView process (memory pressure). Reload the page and make callers wait for it again.
  const onCrash = useCallback(() => {
    readyRef.current = false;
    pending.current.forEach((p) => p.reject(new Error('Vision model restarted, please retry')));
    pending.current.clear();
    setStatus('loading');
    webview.current?.reload();
  }, []);

  const api = useMemo<ClipApi>(
    () => ({
      status,
      progress,
      error,
      embedImages: (images, onPartial) => send({ op: 'images', images }, onPartial),
      reload: () => {
        readyRef.current = false;
        pending.current.forEach((p) => p.reject(new Error('Vision model reloaded')));
        pending.current.clear();
        setError(null);
        setProgress({});
        setStatus('booting');
        setReloadKey((k) => k + 1);
      },
    }),
    [status, progress, error, send]
  );

  useEffect(() => {
    // Nudge the page shortly after mount so a stuck WebView surfaces as an error instead of hanging.
    const t = setTimeout(() => {
      if (!readyRef.current && status === 'booting') setStatus('loading');
    }, 1500);
    return () => clearTimeout(t);
  }, [status, reloadKey]);

  return (
    <ClipContext.Provider value={api}>
      {children}
      <View style={styles.hidden} pointerEvents="none">
        <WebView<object>
          key={reloadKey}
          ref={webview}
          originWhitelist={['*']}
          source={{ html: CLIP_PAGE_HTML, baseUrl: 'https://formforge.local/' }}
          onMessage={onMessage}
          javaScriptEnabled
          domStorageEnabled
          mixedContentMode="always"
          allowsInlineMediaPlayback
          cacheEnabled
          onError={(e) => {
            setError(e.nativeEvent.description || 'WebView failed to load');
            setStatus('error');
          }}
          onContentProcessDidTerminate={onCrash}
          onRenderProcessGone={onCrash}
          style={styles.webview}
        />
      </View>
    </ClipContext.Provider>
  );
}

export function useClip(): ClipApi {
  const ctx = useContext(ClipContext);
  if (!ctx) throw new Error('useClip must be used inside ClipProvider');
  return ctx;
}

const styles = StyleSheet.create({
  // Keep a real (tiny) size: zero-sized WebViews stop executing scripts on some devices.
  hidden: { position: 'absolute', left: 0, bottom: 0, width: 2, height: 2, opacity: 0.01 },
  webview: { width: 2, height: 2, backgroundColor: 'transparent' },
});
