import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  StatusBar,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { SvgXml } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useColorScheme } from '@/hooks/useColorScheme';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// 钱包SVG图标
const WalletIcon = () => {
  const svgCode = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="63" viewBox="0 0 64 63" fill="none">
  <path d="M63.3861 55.8795C63.3861 56.7686 63.2366 57.5993 62.9376 58.3714C62.6386 59.1436 62.2131 59.8222 61.6611 60.4071C61.1091 60.9921 60.4651 61.4484 59.729 61.7759C58.993 62.1035 58.188 62.2673 57.314 62.2673H7.21882C6.3448 62.2673 5.51678 62.1035 4.73476 61.7759C3.95274 61.4484 3.26273 60.9921 2.66471 60.4071C2.0667 59.8222 1.59519 59.1436 1.25018 58.3714C0.90517 57.5993 0.732666 56.7686 0.732666 55.8795V20.8516C0.732666 19.0733 1.34218 17.5641 2.56121 16.3239C3.78024 15.0838 5.26377 14.4637 7.01181 14.4637H57.107C58.855 14.4637 60.3386 15.0838 61.5576 16.3239C62.7766 17.5641 63.3861 19.0733 63.3861 20.8516V30.3983H47.7228C45.9747 30.3983 44.4912 31.0066 43.2722 32.2234C42.0531 33.4401 41.4436 34.9376 41.4436 36.7159C41.4896 37.9326 41.7426 39.009 42.2026 39.9449C42.5706 40.7405 43.1802 41.4659 44.0312 42.121C44.8822 42.7762 46.1127 43.1038 47.7228 43.1038H63.3861V55.8795ZM54.0019 11.2347H22.6752C25.1592 9.92437 27.5053 8.66084 29.7133 7.4441C31.6454 6.41456 33.5544 5.38502 35.4405 4.35547C37.3265 3.32593 38.7986 2.53037 39.8566 1.9688C41.4666 1.07965 42.9042 0.670174 44.1692 0.74037C45.4342 0.810567 46.5037 1.03285 47.3778 1.40723C48.3898 1.92201 49.2638 2.60057 49.9998 3.44292L54.0019 11.2347ZM44.6177 36.7159C44.6177 35.8268 44.9167 35.078 45.5147 34.4696C46.1127 33.8613 46.8487 33.5571 47.7228 33.5571C48.5968 33.5571 49.3328 33.8613 49.9308 34.4696C50.5288 35.078 50.8278 35.8268 50.8278 36.7159C50.8278 37.6051 50.5288 38.3655 49.9308 38.9973C49.3328 39.6291 48.5968 39.9449 47.7228 39.9449C46.8487 39.9449 46.1127 39.6291 45.5147 38.9973C44.9167 38.3655 44.6177 37.6051 44.6177 36.7159Z" fill="url(#paint0_linear_211_650)"/>
  <defs>
    <linearGradient id="paint0_linear_211_650" x1="32.0594" y1="0.732666" x2="32.0594" y2="62.2673" gradientUnits="userSpaceOnUse">
      <stop stop-color="#8DF277"/>
      <stop offset="1" stop-color="#18AD53"/>
    </linearGradient>
  </defs>
</svg>`;

  return <SvgXml xml={svgCode} width={120} height={120} />;
};

export default function CreateAccountScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const handleCreateMnemonicWallet = () => {
    router.push('/create-mnemonic');
  };

  const handleCreatePrivateKeyWallet = () => {
    router.push('/create-wallet');
  };

  const handleImportWallet = () => {
    router.push('/import-wallet');
  };

  const handleSwitchAccount = () => {
    router.push('/switch-account');
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {/* 顶部渐变背景 */}
      <LinearGradient
        colors={['#F0FDF4', '#FFFFFF']}
        style={styles.gradientBackground}
      />

      {/* 主要内容区域 */}
      <View style={styles.content}>
        {/* 钱包图标 */}
        <View style={styles.iconContainer}>
          <WalletIcon />
        </View>

        {/* 标题和副标题 */}
        <View style={styles.textContainer}>
          <Text style={styles.title}>创建钱包</Text>
          <Text style={styles.subtitle}>选择创建方式，安全便捷</Text>
        </View>

        {/* 底部按钮区域 */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.createButton}
            onPress={handleCreateMnemonicWallet}
            activeOpacity={0.8}
          >
            <Text style={styles.createButtonText}>助记词创建</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.createButton}
            onPress={handleCreatePrivateKeyWallet}
            activeOpacity={0.8}
          >
            <Text style={styles.createButtonText}>私钥创建</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.importButton}
            onPress={handleImportWallet}
            activeOpacity={0.8}
          >
            <Text style={styles.importButtonText}>导入已有钱包</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.switchButton}
            onPress={handleSwitchAccount}
            activeOpacity={0.8}
          >
            <Text style={styles.switchButtonText}>切换账户</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  gradientBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: screenHeight * 0.3,
    zIndex: 0,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,
    justifyContent: 'space-between',
    zIndex: 1,
  },
  iconContainer: {
    alignItems: 'center',
    marginTop: 60,
    marginBottom: 40,
  },
  textContainer: {
    alignItems: 'center',
    marginBottom: 60,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    letterSpacing: 0.3,
  },
  buttonContainer: {
    paddingBottom: 20,
  },
  createButton: {
    backgroundColor: '#1F2937',
    borderRadius: 25,
    paddingVertical: 14,
    paddingHorizontal: 20,
    marginBottom: 12,
    shadowColor: '#1F2937',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  importButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 25,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  importButtonText: {
    color: '#1F2937',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  switchButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 25,
    paddingVertical: 14,
    paddingHorizontal: 20,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  switchButtonText: {
    color: '#1F2937',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: 0.3,
  },
});