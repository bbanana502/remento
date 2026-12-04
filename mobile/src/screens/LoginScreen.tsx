import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Sparkles } from 'lucide-react-native';
import { DEMO_EMAIL, DEMO_PASSWORD, useAuth } from '../context/AuthContext';
import { errorMessage, GATEWAY_URL } from '../api/ws';
import { Button } from '../components/ui';
import { colors } from '../theme';
import type { AuthScreenProps } from '../navigation/types';
import { authStyles as s } from './authStyles';

export default function LoginScreen({ navigation }: AuthScreenProps<'Login'>) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState<'form' | 'demo' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async (demo: boolean) => {
    const e = demo ? DEMO_EMAIL : email.trim();
    const p = demo ? DEMO_PASSWORD : password;
    if (!e || !p) {
      setError('이메일과 비밀번호를 입력해 주세요.');
      return;
    }
    setLoading(demo ? 'demo' : 'form');
    setError(null);
    try {
      await login(e, p);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(null);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
          <View style={s.logoRow}>
            <Text style={s.logo}>Remento</Text>
            <Sparkles size={22} color={colors.brandSoft} />
          </View>
          <Text style={s.tagline}>기억을 다시, 콘텐츠를 이어가요</Text>

          <Text style={s.title}>로그인</Text>
          <Text style={s.label}>이메일</Text>
          <TextInput
            style={s.input}
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />
          <Text style={s.label}>비밀번호</Text>
          <TextInput
            style={s.input}
            value={password}
            onChangeText={setPassword}
            placeholder="비밀번호"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            onSubmitEditing={() => submit(false)}
          />
          {error ? <Text style={s.error}>{error}</Text> : null}
          <Button title="로그인" onPress={() => submit(false)} loading={loading === 'form'} style={{ marginTop: 24 }} />

          <View style={s.divider}>
            <View style={s.dividerLine} />
            <Text style={s.dividerText}>또는</Text>
            <View style={s.dividerLine} />
          </View>
          <Button
            title="데모 계정으로 시작"
            variant="soft"
            onPress={() => submit(true)}
            loading={loading === 'demo'}
            icon={<Sparkles size={16} color={colors.brand} />}
          />
          <Text style={s.hint}>
            데모 계정: {DEMO_EMAIL} / {DEMO_PASSWORD}
            {'\n'}서버: {GATEWAY_URL}
          </Text>

          <View style={s.footer}>
            <Text style={s.footerText}>처음이신가요?</Text>
            <Pressable onPress={() => navigation.navigate('Signup')} hitSlop={8}>
              <Text style={s.link}>회원가입</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
