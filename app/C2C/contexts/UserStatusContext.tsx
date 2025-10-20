import React, { createContext, useContext, useState, useCallback } from 'react';
import { resolveC2CBaseUrl } from '../_shared/api';
import { useWallet } from '@/contexts/WalletContext';

interface UserStatus {
  isMerchant: boolean;
  merchantStatus: 'none' | 'pending' | 'approved' | 'rejected';
  realName?: string;
  verificationLevel: 'basic' | 'identity' | 'merchant';
  lastUpdated: number;
}

interface UserStatusContextType {
  userStatus: UserStatus | null;
  refreshUserStatus: () => Promise<void>;
  triggerRefresh: () => Promise<void>;
}

const UserStatusContext = createContext<UserStatusContextType | null>(null);

export const useUserStatus = () => {
  const context = useContext(UserStatusContext);
  if (!context) {
    // 如果没有Provider，返回一个默认的实现
    console.warn('useUserStatus used outside of UserStatusProvider, returning default implementation');
    return {
      userStatus: null,
      refreshUserStatus: async () => {},
      triggerRefresh: async () => {},
    };
  }
  return context;
};

interface UserStatusProviderProps {
  children: React.ReactNode;
}

export const UserStatusProvider: React.FC<UserStatusProviderProps> = ({ children }) => {
  const [userStatus, setUserStatus] = useState<UserStatus | null>(null);
  const { currentAddress } = useWallet();

  const refreshUserStatus = useCallback(async () => {
    try {
      if (!currentAddress) {
        console.warn('refreshUserStatus skipped: wallet address missing');
        return;
      }

      const walletAddress = currentAddress;

      const getApiUrl = () => `${resolveC2CBaseUrl()}/ctoc/v1/user/team-leader/verification-status`;

      console.log('刷新用户状态...', getApiUrl());

      const response = await fetch(getApiUrl(), {
        headers: {
          'x-wallet-address': walletAddress,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        const userData = data.data;

        console.log('刷新用户状态成功', {
          uploaded: userData.identity_info.uploaded,
          real_name: userData.identity_info.real_name,
          is_leader: userData.team_leader_status.is_leader
        });

        setUserStatus({
          isMerchant: userData.team_leader_status.is_leader,
          merchantStatus: userData.team_leader_status.application_status,
          realName: userData.identity_info.real_name,
          verificationLevel: userData.team_leader_status.is_leader ? 'merchant' :
                          userData.identity_info.uploaded ? 'identity' : 'basic',
          lastUpdated: Date.now(),
        });

        console.log('用户状态已更新:', userData.identity_info.uploaded ? 'identity' : 'basic');
      } else {
        console.error('刷新用户状态失败', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Failed to refresh user status:', error);
    }
  }, [currentAddress]);

  const triggerRefresh = useCallback(() => {
    return refreshUserStatus();
  }, [refreshUserStatus]);

  return (
    <UserStatusContext.Provider value={{ userStatus, refreshUserStatus, triggerRefresh }}>
      {children}
    </UserStatusContext.Provider>
  );
};




