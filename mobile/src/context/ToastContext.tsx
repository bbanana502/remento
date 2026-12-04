import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Coins } from 'lucide-react-native';
import { api } from '../api/ws';
import { colors, radius, shadow } from '../theme';

const REASON_LABEL: Record<string, string> = {
  review: '감상록 작성',
  progress: '감상 진행 기록',
  recap: 'AI 복기',
  watch: '감상 진행 기록',
};

interface ToastValue {
  show: (message: string, sub?: string) => void;
}

const ToastContext = createContext<ToastValue>({ show: () => {} });

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<{ message: string; sub?: string } | null>(null);
  const anim = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback(
    (message: string, sub?: string) => {
      setToast({ message, sub });
      if (timer.current) clearTimeout(timer.current);
      Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 8 }).start();
      timer.current = setTimeout(() => {
        Animated.timing(anim, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => setToast(null));
      }, 2600);
    },
    [anim],
  );

  useEffect(() => {
    const off = api.on('points.awarded', (d) => {
      const reason = REASON_LABEL[d.reason] ?? d.reason;
      show(`+${d.amount} 포인트 적립`, `${reason} · 잔액 ${d.balance.toLocaleString()}P`);
    });
    return () => {
      off();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [show]);

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {toast ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.wrap,
            {
              top: insets.top + 8,
              opacity: anim,
              transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-30, 0] }) }],
            },
          ]}
        >
          <View style={styles.toast}>
            <View style={styles.icon}>
              <Coins size={16} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.msg}>{toast.message}</Text>
              {toast.sub ? <Text style={styles.sub}>{toast.sub}</Text> : null}
            </View>
          </View>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.text,
    borderRadius: radius.lg,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minWidth: 240,
    ...shadow,
  },
  icon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  msg: { color: '#fff', fontWeight: '700', fontSize: 14 },
  sub: { color: '#CFC8EA', fontSize: 12, marginTop: 1 },
});
