import { useCallback, useEffect, useRef, useState } from "react";
import type { Action, Req, Res } from "./types";
import { api, ApiError, type ConnState } from "./ws";

export interface ApiState<T> {
  data: T | undefined;
  loading: boolean;
  error: ApiError | undefined;
  reload: () => void;
  setData: (d: T) => void;
}

/** 화면 진입 시 action 을 호출하고 결과를 상태로 들고 있는 훅. payload 가 바뀌면 다시 부른다. */
export function useApi<A extends Action>(action: A, payload: Req<A>, enabled = true): ApiState<Res<A>> {
  const key = JSON.stringify(payload);
  const [data, setData] = useState<Res<A>>();
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<ApiError>();
  const reqNo = useRef(0);

  const load = useCallback(() => {
    if (!enabled) return;
    const no = ++reqNo.current;
    setLoading(true);
    setError(undefined);
    api
      .request(action, JSON.parse(key) as Req<A>)
      .then((d) => {
        if (no === reqNo.current) setData(d);
      })
      .catch((e: ApiError) => {
        if (no === reqNo.current) setError(e);
      })
      .finally(() => {
        if (no === reqNo.current) setLoading(false);
      });
  }, [action, key, enabled]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, reload: load, setData };
}

export function useConnState(): ConnState {
  const [s, setS] = useState<ConnState>(api.state);
  useEffect(() => api.onState(setS), []);
  return s;
}
