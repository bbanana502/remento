import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Minus, Plus, X } from 'lucide-react-native';
import { api, errorMessage } from '../api/ws';
import type { LibraryEntry } from '../api/types';
import { colors, radius, spacing } from '../theme';
import { Button } from './ui';

/** 감상 위치 업데이트 모달 → library.progress */
export function ProgressModal({
  entry,
  visible,
  initialPosition,
  onClose,
  onSaved,
}: {
  entry: LibraryEntry | null;
  visible: boolean;
  initialPosition?: number;
  onClose: () => void;
  onSaved?: (entry: LibraryEntry) => void;
}) {
  const [position, setPosition] = useState(0);
  const [minutes, setMinutes] = useState('30');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = entry?.item.totalUnits ?? 0;
  const unit = entry?.item.unitLabel ?? '';

  useEffect(() => {
    if (visible && entry) {
      const base = initialPosition ?? Math.min(entry.position + 1, total || entry.position + 1);
      setPosition(base);
      setMinutes(entry.item.unitLabel === '페이지' ? '20' : entry.item.unitLabel === '분' ? String(Math.max(1, base - entry.position)) : '60');
      setError(null);
    }
  }, [visible, entry, initialPosition, total]);

  const clamp = (n: number) => Math.max(0, total > 0 ? Math.min(total, n) : n);

  const save = async () => {
    if (!entry) return;
    setSaving(true);
    setError(null);
    try {
      const res = await api.request('library.progress', {
        entryId: entry.id,
        position,
        minutes: Math.max(0, parseInt(minutes, 10) || 0),
      });
      onSaved?.(res.entry);
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const step = unit === '페이지' ? 10 : 1;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.headRow}>
            <Text style={styles.title}>감상 진행 기록</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <X size={22} color={colors.textSub} />
            </Pressable>
          </View>
          {entry ? (
            <>
              <Text style={styles.sub}>
                {entry.item.title} · 현재 {entry.position}
                {unit}
                {total ? ` / ${total}${unit}` : ''}
              </Text>
              <Text style={styles.label}>어디까지 봤나요?</Text>
              <View style={styles.stepper}>
                <Pressable style={styles.stepBtn} onPress={() => setPosition((p) => clamp(p - step))}>
                  <Minus size={20} color={colors.brand} />
                </Pressable>
                <View style={styles.posBox}>
                  <TextInput
                    value={String(position)}
                    onChangeText={(t) => setPosition(clamp(parseInt(t.replace(/[^0-9]/g, ''), 10) || 0))}
                    keyboardType="number-pad"
                    style={styles.posInput}
                  />
                  <Text style={styles.posUnit}>{unit}</Text>
                </View>
                <Pressable style={styles.stepBtn} onPress={() => setPosition((p) => clamp(p + step))}>
                  <Plus size={20} color={colors.brand} />
                </Pressable>
              </View>
              <Text style={styles.label}>감상 시간 (분)</Text>
              <TextInput
                value={minutes}
                onChangeText={(t) => setMinutes(t.replace(/[^0-9]/g, ''))}
                keyboardType="number-pad"
                style={styles.input}
                placeholder="30"
                placeholderTextColor={colors.textMuted}
              />
              {error ? <Text style={styles.error}>{error}</Text> : null}
              <Button title="기록 저장 (+5P)" onPress={save} loading={saving} style={{ marginTop: spacing.lg }} />
            </>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(20,14,48,0.35)' },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.xl,
    paddingBottom: 36,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: 12 },
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '800', color: colors.text },
  sub: { color: colors.textSub, marginTop: 4, fontSize: 13 },
  label: { marginTop: spacing.lg, marginBottom: spacing.sm, fontSize: 13, fontWeight: '700', color: colors.text },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stepBtn: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },
  posBox: {
    flex: 1,
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  posInput: { fontSize: 20, fontWeight: '800', color: colors.text, minWidth: 40, textAlign: 'center', padding: 0 },
  posUnit: { fontSize: 15, color: colors.textSub, marginLeft: 2 },
  input: {
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    fontSize: 15,
    color: colors.text,
  },
  error: { color: colors.danger, marginTop: spacing.sm, fontSize: 13 },
});
