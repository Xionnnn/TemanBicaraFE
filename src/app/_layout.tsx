import { NavigationBar } from 'expo-navigation-bar';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, Platform, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../auth/AuthProvider';
import { Action, styles } from '../components/AuthForm';
import { lockDeviceOrientation } from '../orientation';

function Routes() {
  const { snapshot, controller } = useAuth();
  if (snapshot.phase === 'loading') return <View style={[styles.page, { justifyContent: 'center' }]}>
    <ActivityIndicator accessibilityLabel="Membuka akun" color="#374151" />
  </View>;
  if (snapshot.phase === 'error') return <View style={[styles.page, { justifyContent: 'center', padding: 24, gap: 20 }]}>
    <Text accessibilityRole="alert" style={styles.body}>Akun belum dapat dibuka. Coba lagi.</Text>
    <Action title="Coba lagi" onPress={() => { void controller.restore().catch(() => undefined); }} />
  </View>;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#FAFAFA' } }}>
    <Stack.Screen name="index" />
    <Stack.Screen name="register" />
    <Stack.Screen name="verify-email" />
    <Stack.Screen name="forgot-password" />
    <Stack.Screen name="reset-password" />
    <Stack.Screen name="home" />
    <Stack.Screen name="pecs" />
    <Stack.Screen name="teacher-classes" />
    <Stack.Screen name="catalog-settings" />
    <Stack.Screen name="usage-history" />
    <Stack.Screen name="class-settings" />
  </Stack>;
}

export default function RootLayout() {
  useEffect(() => { void lockDeviceOrientation(); }, []);
  return <SafeAreaProvider><AuthProvider>
    <StatusBar style="dark" hidden={Platform.OS === 'android'} />
    <NavigationBar style="dark" hidden />
    <Routes />
  </AuthProvider></SafeAreaProvider>;
}
