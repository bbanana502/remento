import { useCallback, useEffect, useRef, useState } from 'react';
import { api, errorMessage } from './ws';
import type { Action, Req, Res } from './types';

export interface ApiState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  setData: React.Dispatch<React.SetStateAction<T | null>>;
}

/** 화면 진입 시 액션을 호출하고 로딩/에러/재시도 상태를 관리 */
export function useApi<A extends Action>(action: A, payload: Req<A>, deps: unknown[] = []): ApiState<Res<A>> {
  const [data, setData] = useState<Res<A> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const payloadRef = useRef(payload);
  payloadRef.current = payload;
  const mounted = useRef(true);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.request(action, payloadRef.current);
      if (mounted.current) setData(res);
    } catch (e) {
      if (mounted.current) setError(errorMessage(e));
    } finally {
      if (mounted.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [action, ...deps]);

  useEffect(() => {
    mounted.current = true;
    void reload();
    return () => {
      mounted.current = false;
    };
  }, [reload]);

  return { data, loading, error, reload, setData };
}
