import { createElement, useEffect, useMemo, useRef } from 'react';
import { View } from 'react-native';
import { mapHtml } from '@savran/shared';
import type { MapEvent, MapViewProps } from './types';

/** Web: aynı harita sayfası iframe içinde (srcdoc). */
export function MapView({ init, onEvent, commandRef, label }: MapViewProps) {
  const frame = useRef<HTMLIFrameElement | null>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const html = useMemo(() => mapHtml(init), []);
  const handler = useRef(onEvent);
  useEffect(() => {
    handler.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    const listen = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      const d = e.data as { source?: string; data?: string };
      if (d?.source !== 'savran-map' || typeof d.data !== 'string') return;
      try {
        handler.current(JSON.parse(d.data) as MapEvent);
      } catch {
        // yok say
      }
    };
    window.addEventListener('message', listen);
    return () => window.removeEventListener('message', listen);
  }, []);

  useEffect(() => {
    if (!commandRef) return;
    commandRef.current = (c) => {
      const w = frame.current?.contentWindow as (Window & { __cmd?: (c: unknown) => void }) | null;
      w?.__cmd?.(c);
    };
    return () => {
      commandRef.current = null;
    };
  }, [commandRef]);
  return (
    <View style={{ flex: 1 }}>
      {createElement('iframe', {
        ref: frame,
        srcDoc: html,
        title: label,
        style: { border: 0, width: '100%', height: '100%', flex: 1 },
      })}
    </View>
  );
}
