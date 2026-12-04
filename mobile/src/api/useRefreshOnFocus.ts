import { useCallback, useRef } from 'react';
import { useFocusEffect } from '@react-navigation/native';

/** 다른 화면에서 돌아왔을 때 다시 불러오기 (첫 진입은 건너뜀) */
export function useRefreshOnFocus(refetch: () => void) {
  const first = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (first.current) {
        first.current = false;
        return;
      }
      refetch();
    }, [refetch]),
  );
}
