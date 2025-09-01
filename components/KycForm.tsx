import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { CustomButton } from '@/components/CustomButton';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { useColorScheme } from '@/hooks/useColorScheme';
import { ToastManager } from '@/utils/toast';
import { useWallet } from '@/contexts/WalletContext';
import { Ionicons } from '@expo/vector-icons';

interface KycFormProps {
  onClose: () => void;
}

export const KycForm: React.FC<KycFormProps> = ({ onClose }) => {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { currentAddress } = useWallet();
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    country: '',
    idNumber: '',
  });
  
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async () => {
    // 验证必填字段
    if (!formData.name || !formData.email || !formData.phone || !formData.country || !formData.idNumber) {
      ToastManager.show('请填写所有必填字段', 'error');
      return;
    }

    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      ToastManager.show('请输入有效的邮箱地址', 'error');
      return;
    }

    setLoading(true);

    try {
      // TODO: 调用KYC API
      // const response = await submitKycData({
      //   ...formData,
      //   walletAddress: currentAddress,
      // });
      
      // 模拟提交
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      setSubmitted(true);
      ToastManager.show('KYC信息提交成功！', 'success');
      
      // 3秒后关闭
      setTimeout(() => {
        onClose();
      }, 3000);
      
    } catch (error) {
      console.error('KYC提交失败:', error);
      ToastManager.show('提交失败，请稍后再试', 'error');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <View style={styles.successContainer}>
        <Ionicons name="checkmark-circle" size={80} color="#10b981" />
        <ThemedText style={styles.successTitle}>提交成功！</ThemedText>
        <ThemedText style={styles.successText}>
          您的KYC信息已提交，审核通过后将获得LIF空投资格。
        </ThemedText>
        <ThemedText style={styles.walletText}>
          空投将发送到地址: {currentAddress}
        </ThemedText>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ThemedText style={[styles.title, { color: isDark ? '#fff' : '#1a202c' }]}>
        KYC认证表单
      </ThemedText>
      
      <ScrollView 
        style={styles.formContainer}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.inputGroup}>
          <ThemedText style={[styles.label, { color: isDark ? '#e2e8f0' : '#4a5568' }]}>
            姓名 *
          </ThemedText>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: isDark ? '#374151' : '#f7fafc',
                color: isDark ? '#fff' : '#1a202c',
                borderColor: isDark ? '#4b5563' : '#e2e8f0',
              },
            ]}
            value={formData.name}
            onChangeText={(text) => setFormData({ ...formData, name: text })}
            placeholder="请输入您的真实姓名"
            placeholderTextColor={isDark ? '#9ca3af' : '#a0aec0'}
          />
        </View>

        <View style={styles.inputGroup}>
          <ThemedText style={[styles.label, { color: isDark ? '#e2e8f0' : '#4a5568' }]}>
            邮箱 *
          </ThemedText>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: isDark ? '#374151' : '#f7fafc',
                color: isDark ? '#fff' : '#1a202c',
                borderColor: isDark ? '#4b5563' : '#e2e8f0',
              },
            ]}
            value={formData.email}
            onChangeText={(text) => setFormData({ ...formData, email: text })}
            placeholder="example@email.com"
            placeholderTextColor={isDark ? '#9ca3af' : '#a0aec0'}
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>

        <View style={styles.inputGroup}>
          <ThemedText style={[styles.label, { color: isDark ? '#e2e8f0' : '#4a5568' }]}>
            手机号码 *
          </ThemedText>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: isDark ? '#374151' : '#f7fafc',
                color: isDark ? '#fff' : '#1a202c',
                borderColor: isDark ? '#4b5563' : '#e2e8f0',
              },
            ]}
            value={formData.phone}
            onChangeText={(text) => setFormData({ ...formData, phone: text })}
            placeholder="+86 13800138000"
            placeholderTextColor={isDark ? '#9ca3af' : '#a0aec0'}
            keyboardType="phone-pad"
          />
        </View>

        <View style={styles.inputGroup}>
          <ThemedText style={[styles.label, { color: isDark ? '#e2e8f0' : '#4a5568' }]}>
            国家/地区 *
          </ThemedText>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: isDark ? '#374151' : '#f7fafc',
                color: isDark ? '#fff' : '#1a202c',
                borderColor: isDark ? '#4b5563' : '#e2e8f0',
              },
            ]}
            value={formData.country}
            onChangeText={(text) => setFormData({ ...formData, country: text })}
            placeholder="请输入您所在的国家或地区"
            placeholderTextColor={isDark ? '#9ca3af' : '#a0aec0'}
          />
        </View>

        <View style={styles.inputGroup}>
          <ThemedText style={[styles.label, { color: isDark ? '#e2e8f0' : '#4a5568' }]}>
            身份证号码 *
          </ThemedText>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: isDark ? '#374151' : '#f7fafc',
                color: isDark ? '#fff' : '#1a202c',
                borderColor: isDark ? '#4b5563' : '#e2e8f0',
              },
            ]}
            value={formData.idNumber}
            onChangeText={(text) => setFormData({ ...formData, idNumber: text })}
            placeholder="请输入您的身份证号码"
            placeholderTextColor={isDark ? '#9ca3af' : '#a0aec0'}
            autoCapitalize="characters"
          />
        </View>

        <View style={styles.noteContainer}>
          <ThemedText style={[styles.noteText, { color: isDark ? '#9ca3af' : '#718096' }]}>
            * 所有字段均为必填项
          </ThemedText>
          <ThemedText style={[styles.noteText, { color: isDark ? '#9ca3af' : '#718096' }]}>
            * 您的信息将被安全加密存储
          </ThemedText>
          <ThemedText style={[styles.noteText, { color: isDark ? '#9ca3af' : '#718096' }]}>
            * KYC审核通过后，空投将发送到您当前连接的钱包地址
          </ThemedText>
        </View>

        <CustomButton
          title={loading ? '' : '提交KYC信息'}
          onPress={handleSubmit}
          disabled={loading}
          variant="primary"
          backgroundColor="#8b5cf6"
          style={styles.submitButton}
        >
          {loading && <LoadingSpinner size={20} color="#fff" />}
        </CustomButton>

        <TouchableOpacity onPress={onClose} style={styles.cancelButton}>
          <ThemedText style={[styles.cancelText, { color: isDark ? '#9ca3af' : '#718096' }]}>
            取消
          </ThemedText>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  formContainer: {
    flex: 1,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  noteContainer: {
    marginTop: 20,
    marginBottom: 20,
  },
  noteText: {
    fontSize: 12,
    marginBottom: 4,
  },
  submitButton: {
    marginTop: 10,
    height: 48,
  },
  cancelButton: {
    marginTop: 16,
    padding: 12,
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 16,
  },
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 10,
    color: '#10b981',
  },
  successText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  walletText: {
    fontSize: 12,
    textAlign: 'center',
    opacity: 0.7,
    paddingHorizontal: 20,
  },
});