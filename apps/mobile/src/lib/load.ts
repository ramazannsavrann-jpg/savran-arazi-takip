import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRetryWhile } from './retry';

/**
 * Tek kaydı yükler; ekrana her dönüşte tazeler. data: undefined = henüz gelmedi, null = kayıt yok.
 * İnternet hatasında eldeki bilgi silinmez; hiç bilgi yoksa failed olur ve kendiliğinden yeniden dener.
 */
export function useLoad<T>(fetcher: () => Promise<T>, id: string) {
  const [state, setState] = useState<{ id: string; data?: T; failed?: boolean }>({ id });
  const fetch = useRef(fetcher);
  useEffect(() => {
    fetch.current = fetcher;
  });
  const last = useRef(0);
  const reload = useCallback(() => {
    const mine = ++last.current;
    fetch
      .current()
      .then((data) => mine === last.current && setState({ id, data }))
      .catch(() => {
        if (mine !== last.current) return;
        setState((s) => (s.id === id && s.data !== undefined ? s : { id, failed: true }));
      });
  }, [id]);
  useFocusEffect(reload);
  const current = state.id === id ? state : { id };
  const failed = current.data === undefined && !!current.failed;
  useRetryWhile(failed, reload);
  return { data: current.data, failed, reload };
}
