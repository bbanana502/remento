import React, { useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChartPie, ChevronRight, LogOut, Pencil, Star, Store } from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../api/useApi';
import { useRefreshOnFocus } from '../api/useRefreshOnFocus';
import { api, errorMessage, GATEWAY_URL } from '../api/ws';
import { Button, Card, SectionHeader } from '../components/ui';
import { colors, radius, spacing } from '../theme';
import type { TabScreenProps } from '../navigation/types';

const REASON_LABEL: Record<string, string> = {
  review: '감상록 작성',
  progress: '감상 진행 기록',
  watch: '감상 진행 기록',
  recap: 'AI 복기',
  purchase: '상점 구매',
  shop: '상점 구매',
};

export default function MyScreen({ navigation }: TabScreenProps<'My'>) {
  const { user, setUser, logout } = useAuth();
  const points = useApi('points.get', {});
  const [editing, setEditing] = useState(false);
  const [nickname, setNickname] = useState(user?.nickname ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useRefreshOnFocus(points.reload);

  useEffect(() => {
    if (!editing && user) {
      setNickname(user.nickname);
      setBio(user.bio);
    }
  }, [user, editing]);

  if (!user) return null;

  const save = async () => {
    if (!nickname.trim()) {
      setError('닉네임을 입력해 주세요.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await api.request('profile.update', { nickname: nickname.trim(), bio: bio.trim() });
      setUser(res.user);
      setEditing(false);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const p = points.data;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={points.loading} onRefresh={points.reload} tintColor={colors.brand} />}
      >
        <Text style={st.title}>마이</Text>

        {/* 프로필 */}
        <Card style={{ marginTop: spacing.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={[st.avatarRing, user.avatarFrame ? st.avatarRingOn : null]}>
              <View style={st.avatar}>
                <Text style={st.avatarText}>{user.nickname.charAt(0)}</Text>
              </View>
            </View>
            <View style={{ flex: 1, marginLeft: spacing.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={st.name}>{user.nickname}</Text>
                {user.badge ? (
                  <View style={st.badge}>
                    <Star size={10} color="#fff" fill="#fff" />
                  </View>
                ) : null}
              </View>
              <Text style={st.email}>{user.email}</Text>
              <Text style={st.bio} numberOfLines={2}>
                {user.bio || '자기소개를 적어 보세요.'}
              </Text>
            </View>
            {!editing ? (
              <Pressable onPress={() => setEditing(true)} hitSlop={8} style={st.editBtn}>
                <Pencil size={16} color={colors.brand} />
              </Pressable>
            ) : null}
          </View>
          {editing ? (
            <View style={{ marginTop: spacing.lg }}>
              <Text style={st.label}>닉네임</Text>
              <TextInput style={st.input} value={nickname} onChangeText={setNickname} maxLength={20} />
              <Text style={st.label}>자기소개</Text>
              <TextInput
                style={[st.input, { height: 80, textAlignVertical: 'top', paddingTop: 10 }]}
                value={bio}
                onChangeText={setBio}
                multiline
                maxLength={120}
                placeholder="좋아하는 장르, 요즘 보는 작품 등"
                placeholderTextColor={colors.textMuted}
              />
              {error ? <Text style={st.error}>{error}</Text> : null}
              <View style={{ flexDirection: 'row', gap: 8, marginTop: spacing.md }}>
                <Button title="취소" variant="soft" onPress={() => setEditing(false)} style={{ flex: 1 }} />
                <Button title="저장" onPress={save} loading={saving} style={{ flex: 1 }} />
              </View>
            </View>
          ) : null}
        </Card>

        {/* 포인트 */}
        <Card tint style={{ marginTop: spacing.md }} onPress={() => navigation.navigate('Shop')}>
          <Text style={st.pointLabel}>내 포인트</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <Text style={st.pointValue}>
              {p ? p.balance.toLocaleString() : '-'}
              <Text style={st.pointUnit}> P</Text>
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={st.shopLink}>상점 가기</Text>
              <ChevronRight size={16} color={colors.brand} />
            </View>
          </View>
          {p ? <Text style={st.pointSub}>누적 적립 {p.earnedTotal.toLocaleString()}P</Text> : null}
          {points.error && !p ? <Text style={st.error}>{points.error}</Text> : null}
        </Card>

        {/* 메뉴 */}
        <Card style={{ marginTop: spacing.md, paddingVertical: 4 }}>
          <MenuRow icon={<Store size={18} color={colors.brand} />} label="포인트 상점" onPress={() => navigation.navigate('Shop')} />
          <MenuRow icon={<ChartPie size={18} color={colors.brand} />} label="CPTI 분석" onPress={() => navigation.navigate('Cpti')} />
          <MenuRow icon={<Star size={18} color={colors.brand} />} label="추천 콘텐츠" onPress={() => navigation.navigate('Recommend')} last />
        </Card>

        {/* 적립 내역 */}
        <SectionHeader title="포인트 내역" />
        <Card style={{ paddingVertical: 4 }}>
          {!p || p.history.length === 0 ? (
            <Text style={st.empty}>아직 포인트 내역이 없어요.</Text>
          ) : (
            p.history.slice(0, 15).map((h, i) => (
              <View key={i} style={[st.histRow, i > 0 && st.divider]}>
                <View style={{ flex: 1 }}>
                  <Text style={st.histReason}>{REASON_LABEL[h.reason] ?? h.reason}</Text>
                  <Text style={st.histDate}>{h.createdAt.slice(0, 16).replace('T', ' ')}</Text>
                </View>
                <Text style={[st.histAmount, h.amount < 0 && { color: colors.danger }]}>
                  {h.amount > 0 ? '+' : ''}
                  {h.amount}P
                </Text>
              </View>
            ))
          )}
        </Card>

        <Button
          title="로그아웃"
          variant="outline"
          onPress={logout}
          icon={<LogOut size={16} color={colors.brand} />}
          style={{ marginTop: spacing.xl }}
        />
        <Text style={st.server}>서버 {GATEWAY_URL}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function MenuRow({ icon, label, onPress, last }: { icon: React.ReactNode; label: string; onPress: () => void; last?: boolean }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.menuRow, !last && st.menuDivider, pressed && { opacity: 0.7 }]}>
      {icon}
      <Text style={st.menuLabel}>{label}</Text>
      <ChevronRight size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const st = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '800', color: colors.text, marginTop: spacing.sm },
  avatarRing: { padding: 3, borderRadius: 36, borderWidth: 2, borderColor: 'transparent' },
  avatarRingOn: { borderColor: colors.brand },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.lavenderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 24, fontWeight: '900', color: colors.brand },
  name: { fontSize: 18, fontWeight: '800', color: colors.text },
  badge: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.warning,
    alignItems: 'center',
    justifyContent: 'center',
  },
  email: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  bio: { fontSize: 13, color: colors.textSub, marginTop: 6 },
  editBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: 6, marginTop: 8 },
  input: {
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    fontSize: 15,
    color: colors.text,
  },
  error: { color: colors.danger, fontSize: 13, marginTop: 8 },
  pointLabel: { fontSize: 13, color: colors.textSub, fontWeight: '600' },
  pointValue: { fontSize: 30, fontWeight: '900', color: colors.brand, marginTop: 4 },
  pointUnit: { fontSize: 16, fontWeight: '800' },
  pointSub: { fontSize: 12, color: colors.textSub, marginTop: 4 },
  shopLink: { fontSize: 13, color: colors.brand, fontWeight: '700' },
  menuRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, gap: 12 },
  menuDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  menuLabel: { flex: 1, fontSize: 15, color: colors.text, fontWeight: '600' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  histRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  histReason: { fontSize: 14, color: colors.text, fontWeight: '600' },
  histDate: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  histAmount: { fontSize: 15, fontWeight: '800', color: colors.brand },
  empty: { fontSize: 13, color: colors.textMuted, paddingVertical: 16, textAlign: 'center' },
  server: { fontSize: 11, color: colors.textMuted, textAlign: 'center', marginTop: spacing.md },
});
