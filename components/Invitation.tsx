import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Modal, Clipboard } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useWallet as useWalletContext } from '../contexts/WalletContext';
import { ToastManager as Toast } from '../utils/toast';

const NEXT_POPUP_TIME_KEY = 'next_invitation_popup_time';
const ONE_HOUR = 1000; // 1小时的毫秒数3600000
const HUNDRED_YEARS = 3153600000000; // 100年的毫秒数

interface InvitationProps {
  isVisible: boolean;
  onClose: () => void;
  forceShow?: boolean; // 用于账户管理页面手动打开
}

export const Invitation: React.FC<InvitationProps> = ({ isVisible, onClose, forceShow = false }) => {
  const { currentAddress } = useWalletContext();
  const [invitationCode, setInvitationCode] = useState('');
  const [myReferralCode, setMyReferralCode] = useState('');
  const [referralData, setReferralData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'input' | 'myCode'>('input');

  // API基础URL
  const API_BASE_URL = 'https://life-mainnet.com/nft/v1';

  // 检查用户的邀请状态
  const checkReferralStatus = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/referral/referrer/${currentAddress}`);
      const data = await response.json();
      if (data.success && data.data.referrer_wallet) {
        // 用户已经接受邀请，设置100年后再弹窗
        await AsyncStorage.setItem(NEXT_POPUP_TIME_KEY, String(Date.now() + HUNDRED_YEARS));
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
    try {
      const response = await fetch(`${API_BASE_URL}/referral/validate/${myReferralCode}`);
      const data = await response.json();
      if (data.success) {
        setMyReferralCode(data.data.code);
        setReferralData(data.data);
      }
    } catch (error) {
      console.error('获取推荐码信息失败:', error);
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
        await AsyncStorage.setItem(NEXT_POPUP_TIME_KEY, String(Date.now() + HUNDRED_YEARS));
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
    await AsyncStorage.setItem(NEXT_POPUP_TIME_KEY, String(Date.now() + ONE_HOUR));
    onClose();
  };

  // 复制我的邀请码
  const handleCopyCode = () => {
    if (myReferralCode) {
      Clipboard.setString(myReferralCode);
      Toast.show('邀请码已复制');
    }
  };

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
              {myReferralCode ? (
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
                    </View>
                  )}
                </>
              ) : (
                <Text style={styles.noCodeText}>您还没有生成邀请码</Text>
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
  noCodeText: {
    fontSize: 16,
    color: '#666',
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

// 导出检查是否需要显示弹窗的函数
export const shouldShowInvitation = async () => {
    
    try {
      const nextPopupTime = await AsyncStorage.getItem(NEXT_POPUP_TIME_KEY);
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
  
// 清理测试数据的函数
export const clearInvitationStorage = async () => {
    try {
      await AsyncStorage.removeItem(NEXT_POPUP_TIME_KEY);
      console.log('已清理邀请弹窗存储数据');
    } catch (error) {
      console.error('清理存储数据失败:', error);
    }
  };
export default Invitation;