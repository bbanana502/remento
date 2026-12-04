import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { Award, Check, Coins, Frame, Palette } from 'lucide-react-native';
import { useApi } from '../api/useApi';
import { api, errorMessage } from '../api/ws';
import type { ShopItem } from '../api/types';
import { Button, Card, Chip, Empty, ErrorView, Loading } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { colors, radius, spacing } from '../theme';

const KIND_LABEL: Record<ShopItem['kind'], string> = { frame: '테두리', theme: '테마', badge: '배지' };
const KINDS: (ShopItem['kind'] | 'all')[] = ['all', 'frame', 'theme', 'badge'];

function isColor(s: string) {
  return /^#[0-9a-fA-F]{3,8}$/.test(s);
}

export default function ShopScreen() {
  const { data, loading, error, reload, setData } = useApi('shop.list', {});
  const { setUser } = useAuth();
  const toast = useToast();
  const [kind, setKind] = useState<ShopItem['kind'] | 'all'>('all');
  const [busy, setBusy] = useState<string | null>(null);

  if (!data && loading) return <Loading />;
  if (!data) return <ErrorView message={error ?? ''} onRetry={reload} />;

  const items = kind === 'all' ? data.items : data.items.filter((i) => i.kind === kind);

  const purchase = async (item: ShopItem) => {
    setBusy(item.id);
    try {
      const res = await api.request('shop.purchase', { itemId: item.id });
      if (res.ok) {
        setData((prev) =>
          prev
            ? { balance: res.balance, items: prev.items.map((i) => (i.id === res.item.id ? res.item : i)) }
            : prev,
        );
        toast.show('구매 완료', res.message || item.name);
      } else {
        toast.show('구매하지 못했어요', res.message);
      }
    } catch (e) {
      toast.show('구매하지 못했어요', errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const equip = async (item: ShopItem) => {
    setBusy(item.id);
    try {
      const res = await api.request('shop.equip', { itemId: item.id });
      setData({ items: res.items, balance: res.balance });
      setUser(res.user);
      toast.show('장착했어요', item.name);
    } catch (e) {
      toast.show('장착하지 못했어요', errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <FlatList
      style={{ backgroundColor: colors.bg }}
      data={items}
      keyExtractor={(i) => i.id}
      numColumns={2}
      columnWrapperStyle={{ gap: spacing.md }}
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
      refreshing={loading}
      onRefresh={reload}
      ListHeaderComponent={
        <View>
          <Card tint style={st.balanceCard}>
            <Coins size={22} color={colors.brand} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={st.balanceLabel}>보유 포인트</Text>
              <Text style={st.balance}>{data.balance.toLocaleString()} P</Text>
            </View>
          </Card>
          <Text style={st.help}>감상 기록 +5P · 감상록 +20P · AI 복기 +10P</Text>
          <View style={{ flexDirection: 'row', marginTop: spacing.md }}>
            {KINDS.map((k) => (
              <Chip key={k} label={k === 'all' ? '전체' : KIND_LABEL[k]} active={kind === k} onPress={() => setKind(k)} />
            ))}
          </View>
        </View>
      }
      ListEmptyComponent={<Empty title="상품이 없어요" />}
      renderItem={({ item }) => {
        const afford = data.balance >= item.price;
        return (
          <Card style={st.itemCard}>
            <Preview item={item} />
            <Text style={st.itemName} numberOfLines={1}>{item.name}</Text>
            <Text style={st.itemKind}>{KIND_LABEL[item.kind]}</Text>
            <Text style={st.itemDesc} numberOfLines={2}>{item.description}</Text>
            {item.equipped ? (
              <Button small title="장착 중" variant="soft" disabled icon={<Check size={14} color={colors.brand} />} />
            ) : item.owned ? (
              <Button small title="장착하기" variant="outline" loading={busy === item.id} onPress={() => equip(item)} />
            ) : (
              <Button
                small
                title={`${item.price.toLocaleString()}P`}
                disabled={!afford}
                loading={busy === item.id}
                onPress={() => purchase(item)}
              />
            )}
          </Card>
        );
      }}
    />
  );
}

function Preview({ item }: { item: ShopItem }) {
  const color = isColor(item.preview) ? item.preview : colors.brand;
  const Icon = item.kind === 'frame' ? Frame : item.kind === 'theme' ? Palette : Award;
  return (
    <View style={[st.preview, { backgroundColor: color + '22' }]}>
      {item.kind === 'frame' ? (
        <View style={[st.frameRing, { borderColor: color }]}>
          <View style={st.frameInner} />
        </View>
      ) : (
        <View style={[st.previewIcon, { backgroundColor: color }]}>
          <Icon size={20} color="#fff" />
        </View>
      )}
      {!isColor(item.preview) && item.preview ? (
        <Text style={st.previewText} numberOfLines={1}>{item.preview}</Text>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  balanceCard: { flexDirection: 'row', alignItems: 'center' },
  balanceLabel: { fontSize: 12, color: colors.textSub },
  balance: { fontSize: 22, fontWeight: '900', color: colors.brand, marginTop: 2 },
  help: { fontSize: 11, color: colors.textMuted, marginTop: 8, textAlign: 'center' },
  itemCard: { flex: 1, padding: spacing.md },
  preview: { height: 84, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  previewIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  previewText: { fontSize: 10, color: colors.textSub, marginTop: 4, paddingHorizontal: 6 },
  frameRing: { width: 48, height: 48, borderRadius: 24, borderWidth: 3, padding: 3 },
  frameInner: { flex: 1, borderRadius: 20, backgroundColor: colors.lavenderStrong },
  itemName: { fontSize: 14, fontWeight: '800', color: colors.text, marginTop: 10 },
  itemKind: { fontSize: 11, color: colors.brand, fontWeight: '700', marginTop: 2 },
  itemDesc: { fontSize: 11, color: colors.textSub, marginTop: 4, marginBottom: 10, lineHeight: 16, minHeight: 32 },
});
