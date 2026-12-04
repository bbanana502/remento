import React from 'react';
import { DefaultTheme, NavigationContainer, Theme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { BookOpen, ChartColumn, House, User } from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme';
import { Loading } from '../components/ui';
import type { AuthStackParamList, MainStackParamList, TabParamList } from './types';
import LoginScreen from '../screens/LoginScreen';
import SignupScreen from '../screens/SignupScreen';
import HomeScreen from '../screens/HomeScreen';
import LibraryScreen from '../screens/LibraryScreen';
import DashboardScreen from '../screens/DashboardScreen';
import MyScreen from '../screens/MyScreen';
import RecapScreen from '../screens/RecapScreen';
import ReviewWriteScreen from '../screens/ReviewWriteScreen';
import CptiScreen from '../screens/CptiScreen';
import RecommendScreen from '../screens/RecommendScreen';
import ShopScreen from '../screens/ShopScreen';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const MainStack = createNativeStackNavigator<MainStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

const navTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.brand,
    background: colors.bg,
    card: colors.bg,
    text: colors.text,
    border: colors.border,
  },
};

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarStyle: { borderTopColor: colors.border },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: '홈', tabBarIcon: ({ color, size }) => <House color={color} size={size - 2} /> }}
      />
      <Tab.Screen
        name="Library"
        component={LibraryScreen}
        options={{ title: '기록', tabBarIcon: ({ color, size }) => <BookOpen color={color} size={size - 2} /> }}
      />
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ title: '대시보드', tabBarIcon: ({ color, size }) => <ChartColumn color={color} size={size - 2} /> }}
      />
      <Tab.Screen
        name="My"
        component={MyScreen}
        options={{ title: '마이', tabBarIcon: ({ color, size }) => <User color={color} size={size - 2} /> }}
      />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  const { user, booting } = useAuth();
  if (booting) return <Loading label="Remento 준비 중" />;
  return (
    <NavigationContainer theme={navTheme}>
      {user ? (
        <MainStack.Navigator
          screenOptions={{
            headerTintColor: colors.text,
            headerTitleStyle: { fontSize: 16, fontWeight: '700' },
            headerShadowVisible: false,
            headerBackTitle: '뒤로',
            contentStyle: { backgroundColor: colors.bg },
          }}
        >
          <MainStack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
          <MainStack.Screen name="Recap" component={RecapScreen} options={{ title: 'AI 복기' }} />
          <MainStack.Screen name="ReviewWrite" component={ReviewWriteScreen} options={{ title: '감상록 작성' }} />
          <MainStack.Screen name="Cpti" component={CptiScreen} options={{ title: 'CPTI 분석' }} />
          <MainStack.Screen name="Recommend" component={RecommendScreen} options={{ title: '추천 콘텐츠' }} />
          <MainStack.Screen name="Shop" component={ShopScreen} options={{ title: '포인트 상점' }} />
        </MainStack.Navigator>
      ) : (
        <AuthStack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
          <AuthStack.Screen name="Login" component={LoginScreen} />
          <AuthStack.Screen name="Signup" component={SignupScreen} />
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
}
