import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Modal, Clipboard } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useWallet as useWalletContext } from '../contexts/WalletContext';
import { ToastManager as Toast } from '../utils/toast';
import { useRouter } from 'expo-router';

const NEXT_POPUP_TIME_KEY = 'next_invitation_popup_time';
const ONE_HOUR = 1000 * 60 * 60; // 1小时的毫秒数3600000
const HUNDRED_YEARS = 3153600000000; // 100年的毫秒数

interface InvitationProps {
  isVisible: boolean;
  onClose: () => void;
  forceShow?: boolean; // 用于账户管理页面手动打开
}

export const Invitation: React.FC<InvitationProps> = ({ isVisible, onClose, forceShow = false }) => {
  const { currentAddress } = useWalletContext();
  const router = useRouter();
  const [invitationCode, setInvitationCode] = useState('');
  const [myReferralCode, setMyReferralCode] = useState('');
  const [referralData, setReferralData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMyCode, setLoadingMyCode] = useState(false);
  const [activeTab, setActiveTab] = useState<'input' | 'myCode'>('input');

  // API基础URL
  const API_BASE_URL = 'https://life-mainnet.com/nft/v1';

  // 获取基于地址的存储键
  const getAddressBasedKey = (address: string) => {
    return `${NEXT_POPUP_TIME_KEY}_${address.toLowerCase()}`;
  };

  // 检查用户的邀请状态
  const checkReferralStatus = async () => {
    if (!currentAddress) return false;
    
    try {
      const response = await fetch(`${API_BASE_URL}/referral/referrer/${currentAddress}`);
      const data = await response.json();
      // 修复：检查data.data是否存在且不为null
      if (data.success && data.data && data.data.referrer_wallet) {
        // 用户已经接受邀请，设置100年后再弹窗
        const addressKey = getAddressBasedKey(currentAddress);
        await AsyncStorage.setItem(addressKey, String(Date.now() + HUNDRED_YEARS));
        return true;
      }
      return false;
    } catch (error) {
      console.error('检查邀请状态失败:', error);
      return false;
    }
  };

  // 获取我的推荐码信息
  const fetchMyReferralCode = async () => {
    if (!currentAddress) return;
    
    setLoadingMyCode(true);
    try {
      // 获取用户创建的推荐码
      const response = await fetch(`${API_BASE_URL}/referral/codes/${currentAddress}`);
      const data = await response.json();
      
      // 修复：检查data.data是否存在且不为null
      if (data.success && data.data && data.data.code) {
        setMyReferralCode(data.data.code);
        setReferralData(data.data);
        console.log('获取到用户推荐码:', data.data);
      } else {
        // 没有找到推荐码，清空数据
        setMyReferralCode('');
        setReferralData(null);
      }
    } catch (error) {
      console.error('获取推荐码信息失败:', error);
      setMyReferralCode('');
      setReferralData(null);
    } finally {
      setLoadingMyCode(false);
    }
  };

  // 提交邀请码
  const handleSubmitCode = async () => {
    if (!invitationCode) {
      Toast.show('请输入邀请码');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/referral/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          wallet_address: currentAddress,
          referral_code: invitationCode,
        }),
      });

      const data = await response.json();
      if (data.success) {
        Toast.show('邀请码绑定成功');
        const addressKey = getAddressBasedKey(currentAddress);
        await AsyncStorage.setItem(addressKey, String(Date.now() + HUNDRED_YEARS));
        onClose();
      } else {
        Toast.show(data.message || '邀请码无效');
      }
    } catch (error) {
      Toast.show('绑定失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  // 暂时跳过
  const handleSkip = async () => {
    const addressKey = getAddressBasedKey(currentAddress);
    await AsyncStorage.setItem(addressKey, String(Date.now() + ONE_HOUR));
    onClose();
  };

  // 复制我的邀请码
  const handleCopyCode = () => {
    if (myReferralCode) {
      Clipboard.setString(myReferralCode);
      Toast.show('邀请码已复制');
    }
  };

  // 跳转到NFT推荐收益页面
  const handleGoToNFTReferral = () => {
    onClose();
    // 延迟跳转，确保弹窗关闭动画完成
    setTimeout(() => {
      router.push('/(tabs)/nft');
    }, 300);
  };

  // 当弹窗显示时，获取用户推荐码信息
  useEffect(() => {
    if (isVisible && currentAddress) {
      fetchMyReferralCode();
    }
  }, [isVisible, currentAddress]);

  // 当切换到"我的邀请码"标签时，重新获取数据
  useEffect(() => {
    if (activeTab === 'myCode' && isVisible && currentAddress) {
      fetchMyReferralCode();
    }
  }, [activeTab, isVisible, currentAddress]);

  // 新增：监听地址变化，重新检查邀请状态
  useEffect(() => {
    if (currentAddress) {
      console.log('地址变更，重新检查邀请状态:', currentAddress);
      // 清空之前的推荐码数据
      setMyReferralCode('');
      setReferralData(null);
      // 重新获取推荐码信息
      fetchMyReferralCode();
    }
  }, [currentAddress]);

  return (
    <Modal
      visible={isVisible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.content}>
          <View style={styles.tabs}>
            <TouchableOpacity 
              style={[styles.tab, activeTab === 'input' && styles.activeTab]}
              onPress={() => setActiveTab('input')}
            >
              <Text style={styles.tabText}>输入邀请码</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.tab, activeTab === 'myCode' && styles.activeTab]}
              onPress={() => setActiveTab('myCode')}
            >
              <Text style={styles.tabText}>我的邀请码</Text>
            </TouchableOpacity>
          </View>

          {activeTab === 'input' ? (
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.input}
                value={invitationCode}
                onChangeText={setInvitationCode}
                placeholder="请输入邀请码"
                placeholderTextColor="#999"
              />
              <TouchableOpacity 
                style={styles.button}
                onPress={handleSubmitCode}
                disabled={loading}
              >
                <Text style={styles.buttonText}>
                  {loading ? '提交中...' : '提交'}
                </Text>
              </TouchableOpacity>
              {!forceShow && (
                <TouchableOpacity 
                  style={styles.skipButton}
                  onPress={handleSkip}
                >
                  <Text style={styles.skipText}>暂时跳过</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View style={styles.myCodeContainer}>
              {loadingMyCode ? (
                <Text style={styles.loadingText}>加载中...</Text>
              ) : myReferralCode ? (
                <>
                  <Text style={styles.myCodeTitle}>我的邀请码</Text>
                  <TouchableOpacity 
                    style={styles.codeBox}
                    onPress={handleCopyCode}
                  >
                    <Text style={styles.codeText}>{myReferralCode}</Text>
                    <Text style={styles.copyHint}>点击复制</Text>
                  </TouchableOpacity>
                  {referralData && (
                    <View style={styles.statsContainer}>
                      <Text style={styles.statsText}>
                        已邀请人数: {referralData.total_referrals || 0}
                      </Text>
                      <Text style={styles.statsText}>
                        佣金比例: {(Number(referralData.commission_rate) * 100).toFixed(0)}%
                      </Text>
                      <Text style={styles.statsText}>
                        累计佣金: {parseFloat(referralData.total_commission || '0').toFixed(2)} USDT
                      </Text>
                    </View>
                  )}
                </>
              ) : (
                <View style={styles.noCodeContainer}>
                  <Text style={styles.noCodeText}>您还没有生成邀请码</Text>
                  <Text style={styles.noCodeSubtext}>
                    创建邀请码，邀请好友购买NFT获得佣金
                  </Text>
                  <TouchableOpacity 
                    style={styles.createButton}
                    onPress={handleGoToNFTReferral}
                  >
                    <Text style={styles.createButtonText}>去NFT页面创建</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}

          <TouchableOpacity 
            style={styles.closeButton}
            onPress={onClose}
          >
            <Text style={styles.closeText}>×</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    width: '80%',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    position: 'relative',
  },
  tabs: {
    flexDirection: 'row',
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#007AFF',
  },
  tabText: {
    fontSize: 16,
    color: '#333',
  },
  inputContainer: {
    alignItems: 'center',
  },
  input: {
    width: '100%',
    height: 44,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    marginBottom: 16,
    fontSize: 16,
  },
  button: {
    width: '100%',
    height: 44,
    backgroundColor: '#007AFF',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  skipButton: {
    marginTop: 12,
    padding: 8,
  },
  skipText: {
    color: '#666',
    fontSize: 14,
  },
  myCodeContainer: {
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    marginVertical: 20,
  },
  myCodeTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  codeBox: {
    width: '100%',
    padding: 16,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    alignItems: 'center',
  },
  codeText: {
    fontSize: 24,
    fontWeight: '600',
    color: '#007AFF',
    marginBottom: 8,
  },
  copyHint: {
    fontSize: 12,
    color: '#666',
  },
  statsContainer: {
    marginTop: 20,
    width: '100%',
  },
  statsText: {
    fontSize: 14,
    color: '#333',
    marginBottom: 8,
  },
  noCodeContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  noCodeText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
  },
  noCodeSubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  createButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  createButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  closeButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeText: {
    fontSize: 24,
    color: '#666',
  },
});

// 修改：导出检查是否需要显示弹窗的函数，支持指定地址
export const shouldShowInvitation = async (address?: string) => {
  
  try {
    // 如果没有指定地址，使用全局键（向后兼容）
    const key = address ? `next_invitation_popup_time_${address.toLowerCase()}` : NEXT_POPUP_TIME_KEY;
    const nextPopupTime = await AsyncStorage.getItem(key);
    console.log('下次弹窗时间:', nextPopupTime, '当前时间:', Date.now());
    if (!nextPopupTime) {
      console.log('首次进入，应该显示弹窗');
      return true;
    }
    const shouldShow = Date.now() >= Number(nextPopupTime);
    console.log('是否应该显示弹窗:', shouldShow);
    return shouldShow;
  } catch (error) {
    console.error('检查弹窗时间失败:', error);
    return false;
  }
};

// 新增：检查指定地址是否需要显示邀请弹窗
export const shouldShowInvitationForAddress = async (address: string) => {
  if (!address) return false;
  
  try {
    // 首先检查本地存储的弹窗时间
    const key = `next_invitation_popup_time_${address.toLowerCase()}`;
    const nextPopupTime = await AsyncStorage.getItem(key);
    if (nextPopupTime && Date.now() < Number(nextPopupTime)) {
      console.log('本地存储显示还未到时间，不显示弹窗');
      return false;
    }

    // 检查该地址是否已经有推荐人
    const API_BASE_URL = 'https://life-mainnet.com/nft/v1';
    const response = await fetch(`${API_BASE_URL}/referral/referrer/${address}`);
    const data = await response.json();
    
    // 修复：检查data.data是否存在且不为null
    if (data.success && data.data && data.data.referrer_wallet) {
      // 该地址已经有推荐人，设置100年后再弹窗
      await AsyncStorage.setItem(key, String(Date.now() + HUNDRED_YEARS));
      console.log('该地址已有推荐人，设置100年后弹窗');
      return false;
    }
    
    // 没有推荐人，需要显示弹窗
    console.log('该地址没有推荐人，需要显示弹窗');
    return true;
  } catch (error) {
    console.error('检查地址邀请状态失败:', error);
    return false;
  }
};

// 清理测试数据的函数
export const clearInvitationStorage = async (address?: string) => {
  try {
    if (address) {
      // 清理指定地址的存储
      const key = `next_invitation_popup_time_${address.toLowerCase()}`;
      await AsyncStorage.removeItem(key);
      console.log(`已清理地址 ${address} 的邀请弹窗存储数据`);
    } else {
      // 清理全局存储（向后兼容）
      await AsyncStorage.removeItem(NEXT_POPUP_TIME_KEY);
      console.log('已清理全局邀请弹窗存储数据');
    }
  } catch (error) {
    console.error('清理存储数据失败:', error);
  }
};

export default Invitation;