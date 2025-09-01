import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';

interface PaymentPasswordContextType {
  isPasswordSet: boolean;
  isPasswordVerified: boolean;
  setPassword: (password: string) => Promise<boolean>;
  verifyPassword: (password: string) => Promise<boolean>;
  resetPasswordVerification: () => void;
  changePassword: (oldPassword: string, newPassword: string) => Promise<boolean>;
  clearPassword: () => Promise<void>;
  resetAll: () => Promise<boolean>;
}

const PaymentPasswordContext = createContext<PaymentPasswordContextType | undefined>(undefined);

const STORAGE_KEY = 'payment_password';
const VERIFICATION_KEY = 'password_verified';

export const usePaymentPassword = () => {
  const context = useContext(PaymentPasswordContext);
  if (!context) {
    throw new Error('usePaymentPassword must be used within a PaymentPasswordProvider');
  }
  return context;
};

export const PaymentPasswordProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isPasswordSet, setIsPasswordSet] = useState(false);
  const [isPasswordVerified, setIsPasswordVerified] = useState(false);

  // 初始化时检查是否已设置密码
  useEffect(() => {
    checkPasswordStatus();
  }, []);

  // 检查密码状态
  const checkPasswordStatus = async () => {
    try {
      const hashedPassword = await AsyncStorage.getItem(STORAGE_KEY);
      const hasPassword = !!hashedPassword;
      setIsPasswordSet(hasPassword);

      // 不再从存储中恢复验证状态，每次使用都需要重新验证
      // const verified = await AsyncStorage.getItem(VERIFICATION_KEY);
      // setIsPasswordVerified(verified === 'true');
      setIsPasswordVerified(false);
    } catch (error) {
      console.error('检查密码状态失败:', error);
    }
  };

  // 验证密码强度
  const validatePasswordStrength = (password: string): boolean => {
    // 至少6位，包含数字和字母
    const hasNumber = /\d/.test(password);
    const hasLetter = /[a-zA-Z]/.test(password);
    const isLongEnough = password.length >= 6;

    return hasNumber && hasLetter && isLongEnough;
  };

  // 设置支付密码
  const setPassword = async (password: string): Promise<boolean> => {
    try {
      const isValid = validatePasswordStrength(password);
      
      if (!isValid) {
        Alert.alert('密码强度不足', '支付密码至少需要6位，且包含数字和字母');
        return false;
      }

      // 简单的密码哈希
      const hashedPassword = await hashPassword(password);
      await AsyncStorage.setItem(STORAGE_KEY, hashedPassword);
      
      // 设置密码后，验证状态应该是false，需要用户每次转账时重新验证
      await AsyncStorage.removeItem(VERIFICATION_KEY);

      setIsPasswordSet(true);
      setIsPasswordVerified(false);

      return true;
    } catch (error) {
      console.error('设置密码失败:', error);
      Alert.alert('设置失败', '无法设置支付密码，请重试');
      return false;
    }
  };

  // 验证支付密码
  const verifyPassword = async (password: string): Promise<boolean> => {
    try {
      const storedHash = await AsyncStorage.getItem(STORAGE_KEY);
      if (!storedHash) {
        Alert.alert('密码未设置', '请先设置支付密码');
        return false;
      }

      const inputHash = await hashPassword(password);
      const isValid = inputHash === storedHash;

      if (isValid) {
        setIsPasswordVerified(true);
        // 不再持久化验证状态，每次操作都需要重新验证
        // await AsyncStorage.setItem(VERIFICATION_KEY, 'true');
        return true;
      } else {
        setIsPasswordVerified(false);
        // await AsyncStorage.removeItem(VERIFICATION_KEY);
        Alert.alert('密码错误', '支付密码不正确，请重试');
        return false;
      }
    } catch (error) {
      console.error('验证密码失败:', error);
      Alert.alert('验证失败', '无法验证支付密码，请重试');
      return false;
    }
  };

  // 重置密码验证状态
  const resetPasswordVerification = () => {
    setIsPasswordVerified(false);
    // AsyncStorage.removeItem(VERIFICATION_KEY);
  };

  // 修改密码
  const changePassword = async (oldPassword: string, newPassword: string): Promise<boolean> => {
    try {
      // 先验证旧密码
      const isOldPasswordValid = await verifyPassword(oldPassword);
      if (!isOldPasswordValid) {
        return false;
      }

      // 设置新密码
      return await setPassword(newPassword);
    } catch (error) {
      console.error('修改密码失败:', error);
      Alert.alert('修改失败', '无法修改支付密码，请重试');
      return false;
    }
  };

  // 清除密码
  const clearPassword = async () => {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
      // await AsyncStorage.removeItem(VERIFICATION_KEY);
      setIsPasswordSet(false);
      setIsPasswordVerified(false);
      console.log('支付密码已清除，状态已重置');
    } catch (error) {
      console.error('清除密码失败:', error);
    }
  };

  // 重置所有状态（用于测试或特殊情况）
  const resetAll = async () => {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
      // await AsyncStorage.removeItem(VERIFICATION_KEY);
      setIsPasswordSet(false);
      setIsPasswordVerified(false);
      console.log('所有支付密码状态已重置');
      return true;
    } catch (error) {
      console.error('重置失败:', error);
      return false;
    }
  };

  // 简单的密码哈希函数
  const hashPassword = async (password: string): Promise<string> => {
    const str = password + 'life_wallet_salt';
    let hash = 0;

    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
    }

    return Math.abs(hash).toString();
  };

  const value: PaymentPasswordContextType = {
    isPasswordSet,
    isPasswordVerified,
    setPassword,
    verifyPassword,
    resetPasswordVerification,
    changePassword,
    clearPassword,
    resetAll,
  };

  return (
    <PaymentPasswordContext.Provider value={value}>
      {children}
    </PaymentPasswordContext.Provider>
  );
};
