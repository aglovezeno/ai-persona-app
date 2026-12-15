import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';

export default function RootLayout() {
  const scheme = useColorScheme();
  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerBackTitle: '뒤로', headerShadowVisible: false }}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="test" options={{ title: '나를 알아가는 시간', gestureEnabled: false }} />
        <Stack.Screen name="result" options={{ title: '나의 페르소나', headerBackVisible: false }} />
        <Stack.Screen name="chat" options={{ title: '나를 닮은 AI' }} />
      </Stack>
    </ThemeProvider>
  );
}
