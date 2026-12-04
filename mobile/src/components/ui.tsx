import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { ChevronRight, RefreshCw, WifiOff } from 'lucide-react-native';
import { colors, radius, shadow, spacing } from '../theme';

export function Card({
  children,
  style,
  tint,
  onPress,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  tint?: boolean;
  onPress?: () => void;
}) {
  const inner = [styles.card, tint && styles.cardTint, style];
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [inner, pressed && { opacity: 0.85 }]}>
        {children}
      </Pressable>
    );
  }
  return <View style={inner}>{children}</View>;
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
  style,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.sectionHeader, style]}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {actionLabel ? (
        <Pressable onPress={onAction} hitSlop={8} style={styles.sectionAction}>
          <Text style={styles.sectionActionText}>{actionLabel}</Text>
          <ChevronRight size={14} color={colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

type BtnVariant = 'primary' | 'soft' | 'outline' | 'ghost' | 'danger';

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  icon,
  style,
  small,
}: {
  title: string;
  onPress?: () => void;
  variant?: BtnVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
}) {
  const bg: Record<BtnVariant, string> = {
    primary: colors.brand,
    soft: colors.lavender,
    outline: colors.bg,
    ghost: 'transparent',
    danger: colors.danger,
  };
  const fg: Record<BtnVariant, string> = {
    primary: '#fff',
    soft: colors.brand,
    outline: colors.brand,
    ghost: colors.brand,
    danger: '#fff',
  };
  const isDisabled = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.btn,
        small && styles.btnSmall,
        { backgroundColor: bg[variant] },
        variant === 'outline' && { borderWidth: 1, borderColor: colors.lavenderStrong },
        (pressed || isDisabled) && { opacity: isDisabled ? 0.55 : 0.85 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg[variant]} size="small" />
      ) : (
        <>
          {icon}
          <Text style={[styles.btnText, small && { fontSize: 13 }, { color: fg[variant] }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Chip({
  label,
  active,
  onPress,
  style,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, active ? styles.chipActive : null, style]}
      hitSlop={4}
    >
      <Text style={[styles.chipText, active ? styles.chipTextActive : null]}>{label}</Text>
    </Pressable>
  );
}

export function Tag({ label, style, textStyle }: { label: string; style?: StyleProp<ViewStyle>; textStyle?: StyleProp<TextStyle> }) {
  return (
    <View style={[styles.tag, style]}>
      <Text style={[styles.tagText, textStyle]}>{label}</Text>
    </View>
  );
}

export function ProgressBar({ value, height = 6, style }: { value: number; height?: number; style?: StyleProp<ViewStyle> }) {
  const pct = Math.max(0, Math.min(1, isFinite(value) ? value : 0));
  return (
    <View style={[{ height, borderRadius: height, backgroundColor: colors.lavenderStrong, overflow: 'hidden' }, style]}>
      <View style={{ width: `${pct * 100}%`, height: '100%', backgroundColor: colors.brand, borderRadius: height }} />
    </View>
  );
}

export function Cover({
  title,
  color,
  width = 56,
  height = 76,
}: {
  title: string;
  color: string;
  width?: number;
  height?: number;
}) {
  const initial = (title || '?').trim().charAt(0);
  return (
    <View style={[styles.cover, { width, height, backgroundColor: color || colors.brandSoft }]}>
      <View style={styles.coverShine} />
      <Text style={[styles.coverText, { fontSize: Math.round(width * 0.42) }]}>{initial}</Text>
    </View>
  );
}

export function Loading({ label = '불러오는 중이에요' }: { label?: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.brand} size="large" />
      <Text style={styles.centerText}>{label}</Text>
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.center}>
      <View style={styles.errorIcon}>
        <WifiOff size={26} color={colors.brand} />
      </View>
      <Text style={styles.errorTitle}>불러오지 못했어요</Text>
      <Text style={styles.centerText}>{message}</Text>
      {onRetry ? (
        <Button
          title="다시 시도"
          variant="soft"
          onPress={onRetry}
          icon={<RefreshCw size={16} color={colors.brand} />}
          style={{ marginTop: spacing.lg, paddingHorizontal: 20 }}
        />
      ) : null}
    </View>
  );
}

export function Empty({ title, desc, children }: { title: string; desc?: string; children?: React.ReactNode }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      {desc ? <Text style={styles.emptyDesc}>{desc}</Text> : null}
      {children}
    </View>
  );
}

export const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bg,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    ...shadow,
  },
  cardTint: { backgroundColor: colors.lavender, borderColor: colors.lavenderStrong },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xxl,
    marginBottom: spacing.md,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  sectionAction: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  sectionActionText: { fontSize: 12, color: colors.textMuted },
  btn: {
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: spacing.lg,
  },
  btnSmall: { height: 36, borderRadius: radius.sm, paddingHorizontal: spacing.md },
  btnText: { fontSize: 15, fontWeight: '700' },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: spacing.sm,
  },
  chipActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  chipText: { fontSize: 13, color: colors.textSub, fontWeight: '600' },
  chipTextActive: { color: '#fff' },
  tag: {
    alignSelf: 'flex-start',
    backgroundColor: colors.lavender,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: { fontSize: 11, color: colors.brand, fontWeight: '600' },
  cover: {
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  coverShine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '45%',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  coverText: { color: '#fff', fontWeight: '800' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xxl, minHeight: 280 },
  centerText: { marginTop: spacing.sm, color: colors.textSub, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  errorIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  errorTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  empty: { alignItems: 'center', paddingVertical: spacing.xxl, paddingHorizontal: spacing.lg },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  emptyDesc: { fontSize: 13, color: colors.textSub, marginTop: 6, textAlign: 'center', lineHeight: 19 },
});
