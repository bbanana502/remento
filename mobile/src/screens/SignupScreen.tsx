import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Sparkles } from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../api/ws';
import { Button } from '../components/ui';
import { colors } from '../theme';
import type { AuthScreenProps } from '../navigation/types';
import { authStyles as s } from './authStyles';

export default function SignupScreen({ navigation }: AuthScreenProps<'Signup'>) {
  const { signup } = useAuth();
  const [email, setEmail] = useState('');
  const [nickname, setNickname] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!email.trim() || !nickname.trim() || !password) {
      setError('모든 항목을 입력해 주세요.');
      return;
    }
    if (password.length < 6) {
      setError('비밀번호는 6자 이상으로 정해 주세요.');
      return;
    }
    if (password !== password2) {
      setError('비밀번호가 서로 달라요.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await signup(email.trim(), password, nickname.trim());
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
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
          <Text style={s.tagline}>감상 기록을 남기고, 잊은 내용은 AI로 복기해요</Text>

          <Text style={s.title}>회원가입</Text>
          <Text style={s.label}>이메일</Text>
          <TextInput
            style={s.input}
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <Text style={s.label}>닉네임</Text>
          <TextInput
            style={s.input}
            value={nickname}
            onChangeText={setNickname}
            placeholder="민지"
            placeholderTextColor={colors.textMuted}
            maxLength={20}
          />
          <Text style={s.label}>비밀번호</Text>
          <TextInput
            style={s.input}
            value={password}
            onChangeText={setPassword}
            placeholder="6자 이상"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
          />
          <Text style={s.label}>비밀번호 확인</Text>
          <TextInput
            style={s.input}
            value={password2}
            onChangeText={setPassword2}
            placeholder="한 번 더 입력"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            onSubmitEditing={submit}
          />
          {error ? <Text style={s.error}>{error}</Text> : null}
          <Button title="가입하고 시작하기" onPress={submit} loading={loading} style={{ marginTop: 24 }} />
          <View style={s.footer}>
            <Text style={s.footerText}>이미 계정이 있나요?</Text>
            <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
              <Text style={s.link}>로그인</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
