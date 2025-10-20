import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { ThemedText } from './ThemedText';
import { useColorScheme } from '@/hooks/useColorScheme';
import { Ionicons } from '@expo/vector-icons';
import { usePaymentPassword } from '@/contexts/PaymentPasswordContext';
import PaymentPasswordModal from './PaymentPasswordModal';

interface PaymentPasswordManagerProps {
  onClose?: () => void;
}

export default function PaymentPasswordManager({ onClose }: PaymentPasswordManagerProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { isPasswordSet, clearPassword } = usePaymentPassword();
  
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [showChangeModal, setShowChangeModal] = useState(false);

  const handleClearPassword = () => {
    Alert.alert(
      '清除支付密码',
      '确定要清除支付密码吗？清除后需要重新设置才能进行转账操作。',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '确定清除',
          style: 'destructive',
          onPress: async () => {
            try {
              await clearPassword();
              Alert.alert('成功', '支付密码已清除');
            } catch (error) {
              Alert.alert('失败', '清除支付密码失败，请重试');
            }
          }
        }
      ]
    );
  };

  const handleSetupPassword = () => {
    if (isPasswordSet) {
      setShowChangeModal(true);
    } else {
      setShowSetupModal(true);
    }
  };

  return (
    <View style={styles.container}>
      {/* 标题 */}
      <View style={styles.header}>
        <Ionicons name="shield-checkmark" size={24} color="#8b5cf6" />
        <ThemedText style={[styles.title, { color: isDark ? '#fff' : '#333' }]}>
          支付密码管理
        </ThemedText>
      </View>

      {/* 状态显示 */}
      <View style={[styles.statusCard, { backgroundColor: isDark ? '#4A5568' : '#F7FAFC' }]}>
        <View style={styles.statusRow}>
          <View style={styles.statusInfo}>
            <Ionicons 
              name={isPasswordSet ? "checkmark-circle" : "close-circle"} 
              size={20} 
              color={isPasswordSet ? "#48BB78" : "#F56565"} 
            />
            <ThemedText style={[styles.statusText, { color: isDark ? '#fff' : '#333' }]}>
              {isPasswordSet ? '支付密码已设置' : '支付密码未设置'}
            </ThemedText>
          </View>
          <View style={[styles.statusDot, { backgroundColor: isPasswordSet ? '#48BB78' : '#F56565' }]} />
        </View>
        <ThemedText style={[styles.statusDescription, { color: isDark ? '#CBD5E0' : '#718096' }]}>
          {isPasswordSet 
            ? '您的账户已受到支付密码保护，转账时需要验证密码'
            : '为了保障您的资金安全，建议设置支付密码'
          }
        </ThemedText>
      </View>

      {/* 操作按钮 */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          onPress={handleSetupPassword}
          style={[styles.button, { backgroundColor: '#8b5cf6' }]}
        >
          <Ionicons 
            name={isPasswordSet ? "key" : "shield-checkmark"} 
            size={20} 
            color="white" 
          />
          <ThemedText style={styles.buttonText}>
            {isPasswordSet ? '修改密码' : '设置密码'}
          </ThemedText>
        </TouchableOpacity>

        {isPasswordSet && (
          <TouchableOpacity
            onPress={handleClearPassword}
            style={[styles.button, styles.clearButton]}
          >
            <Ionicons name="trash" size={20} color="#F56565" />
            <ThemedText style={[styles.buttonText, { color: '#F56565' }]}>
              清除密码
            </ThemedText>
          </TouchableOpacity>
        )}
      </View>

      {/* 说明信息 */}
      <View style={styles.infoContainer}>
        <Ionicons name="information-circle" size={16} color="#8b5cf6" />
        <ThemedText style={[styles.infoText, { color: isDark ? '#718096' : '#A0AEC0' }]}>
          支付密码用于转账验证，确保只有您本人能进行资金操作
        </ThemedText>
      </View>

      {/* 弹窗 */}
      <PaymentPasswordModal
        visible={showSetupModal}
        onClose={() => setShowSetupModal(false)}
        mode="setup"
        onSuccess={() => {
          setShowSetupModal(false);
          onClose?.();
        }}
      />

      <PaymentPasswordModal
        visible={showChangeModal}
        onClose={() => setShowChangeModal(false)}
        mode="change"
        onSuccess={() => {
          setShowChangeModal(false);
          onClose?.();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  statusCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statusInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 12,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  buttonContainer: {
    gap: 16,
    marginBottom: 24,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
  },
  clearButton: {
    backgroundColor: 'rgba(245, 101, 101, 0.1)',
    borderWidth: 1,
    borderColor: '#F56565',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    borderRadius: 8,
  },
  infoText: {
    fontSize: 12,
    marginLeft: 8,
    flex: 1,
    lineHeight: 16,
  },
});
