import type { MapInit } from './mapHtml';

export type MapEvent =
  | { type: 'ready' }
  | { type: 'tap'; id: string }
  | { type: 'pick'; lat: number; lng: number }
  | { type: 'error'; message: string };

export type MapCommand =
  | { type: 'points'; points: import('./mapHtml').MapPoint[]; selected: string[]; fit?: boolean }
  | { type: 'select'; selected: string[] }
  | { type: 'center'; lat: number; lng: number }
  | { type: 'focus'; lat: number; lng: number };

export type MapViewProps = {
  init: MapInit;
  onEvent: (e: MapEvent) => void;
  /** Komut gönderme işlevini dışarı verir. */
  commandRef?: { current: ((c: MapCommand) => void) | null };
  label: string;
};
