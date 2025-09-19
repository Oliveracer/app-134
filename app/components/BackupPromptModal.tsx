import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Dimensions,
  Image,
  TouchableWithoutFeedback,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

interface BackupPromptModalProps {
  visible: boolean;
  onClose: () => void;
  onGoToBackup: () => void;
}

export default function BackupPromptModal({ visible, onClose, onGoToBackup }: BackupPromptModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback onPress={() => {}}>
            <View style={styles.container}>
              {/* 渐变绿色顶部 */}
              <LinearGradient
                colors={['#4CAF50', '#45A049']}
                style={styles.topSection}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                  <Ionicons name="close" size={24} color="white" />
                </TouchableOpacity>
              </LinearGradient>

              {/* 中间图片区域 */}
              <View style={styles.imageSection}>
                <Image
                  source={require('../../assets/images/Rectangle 5239.png')}
                  style={styles.backgroundImage}
                  resizeMode="cover"
                />
                <View style={styles.imageOverlay}>
                  <Image
                    source={require('../../assets/images/Group 1000006777.png')}
                    style={styles.centerImage}
                    resizeMode="contain"
                  />
                  <Text style={styles.successTitle}>钱包创建成功!</Text>
                  <Text style={styles.successSubtitle}>
                    强烈建议您在使用钱包前做好备份，导出助记词
                  </Text>
                </View>
              </View>

              {/* 底部半屏弹窗 */}
              <View style={styles.bottomSection}>
                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={onGoToBackup}
                  activeOpacity={0.8}
                >
                  <Text style={styles.primaryButtonText}>去备份</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={onClose}
                  activeOpacity={0.8}
                >
                  <Text style={styles.secondaryButtonText}>稍后备份</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
    maxHeight: height * 0.8,
  },
  topSection: {
    height: 60,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingRight: 20,
  },
  closeButton: {
    padding: 8,
  },
  imageSection: {
    height: 280,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backgroundImage: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  imageOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  centerImage: {
    width: 120,
    height: 120,
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 12,
  },
  successSubtitle: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
    lineHeight: 24,
  },
  bottomSection: {
    padding: 24,
    paddingBottom: 40,
    gap: 16,
  },
  primaryButton: {
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: '#666666',
    fontSize: 16,
    fontWeight: '500',
  },
});