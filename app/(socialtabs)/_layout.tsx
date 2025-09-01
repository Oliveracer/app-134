import { Stack } from 'expo-router';

export default function SocialTabsLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
    </Stack>
  );
}

// 这个布局文件会告诉 Expo Router 只有 index.tsx 是路由
// 其他文件（components, pages, store, utils）不是路由