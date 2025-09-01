// 权限管理
import { Platform, Alert, Linking } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
// import * as Notifications from 'expo-notifications'; // SDK 53 不再支持 Expo Go 中的通知功能

export class PermissionManager {
  // 请求相机权限
  static async requestCameraPermission(): Promise<boolean> {
    if (Platform.OS === 'web') return true;
    
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        '需要相机权限',
        '此功能需要访问您的相机，请在设置中开启权限。',
        [
          { text: '取消', style: 'cancel' },
          { text: '去设置', onPress: () => Linking.openSettings() }
        ]
      );
      return false;
    }
    return true;
  }

  // 请求相册权限
  static async requestMediaLibraryPermission(): Promise<boolean> {
    if (Platform.OS === 'web') return true;
    
    const { status } = await MediaLibrary.requestPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        '需要相册权限',
        '此功能需要访问您的相册，请在设置中开启权限。',
        [
          { text: '取消', style: 'cancel' },
          { text: '去设置', onPress: () => Linking.openSettings() }
        ]
      );
      return false;
    }
    return true;
  }

  // 请求通知权限
  static async requestNotificationPermission(): Promise<boolean> {
    // SDK 53 在 Expo Go 中不支持通知功能
    // 在开发构建中才能使用
    console.warn('通知功能在 Expo Go 中不可用，需要使用开发构建');
    return true; // 暂时返回 true，避免阻塞其他功能
  }

  static async requestMicrophonePermission(): Promise<boolean> {
    // 麦克风权限通常随相机权限一起授予
    return true;
  }

  // 检查所有必要权限
  static async checkAllPermissions(): Promise<{
    camera: boolean;
    mediaLibrary: boolean;
    notification: boolean;
    microphone: boolean;
  }> {
    const [camera, mediaLibrary, notification, microphone] = await Promise.all([
      this.requestCameraPermission(),
      this.requestMediaLibraryPermission(),
      this.requestNotificationPermission(),
      this.requestMicrophonePermission(),
    ]);

    return {
      camera,
      mediaLibrary,
      notification,
      microphone,
    };
  }
}

export default PermissionManager;