import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// 账户类型
export type AccountType = 'privateKey' | 'mnemonic';

// 基础账户接口
export interface BaseAccount {
  address: string;
  name: string;
  createdAt: number;
}

// 私钥账户
export interface PrivateKeyAccount extends BaseAccount {
  type: 'privateKey';
  privateKey: string; // 暂时明文存储，后续添加加密
}

// 助记词派生账户
export interface MnemonicDerivedAccount extends BaseAccount {
  type: 'mnemonicDerived';
  mnemonicId: string; // 关联的助记词ID
  derivationPath: string; // 派生路径
  index: number; // 派生索引
  privateKey: string; // 派生的私钥
}

// 助记词钱包
export interface MnemonicWallet {
  id: string;
  name: string;
  mnemonic: string; // 暂时明文存储，后续添加加密
  createdAt: number;
  derivedAccounts: MnemonicDerivedAccount[];
}

// 统一的账户类型
export type WalletAccount = PrivateKeyAccount | MnemonicDerivedAccount;

interface WalletContextType {
  // 硬件钱包连接状态（保留原有功能）
  walletConnected: boolean;
  setWalletConnected: (connected: boolean) => void;

  // 当前钱包模式：hardware（硬件钱包）或 internal（内置钱包）
  walletMode: 'hardware' | 'internal';
  setWalletMode: (mode: 'hardware' | 'internal') => void;

  // 当前选中的地址
  currentAddress: string;
  setCurrentAddress: (address: string) => void;

  // 所有账户列表
  accounts: WalletAccount[];

  // 助记词钱包列表
  mnemonicWallets: MnemonicWallet[];

  // 是否有任何钱包
  hasWallet: boolean;

  // 账户管理功能
  addAccount: (account: WalletAccount) => Promise<void>;
  removeAccount: (address: string) => Promise<void>;
  getAccount: (address: string) => WalletAccount | undefined;

  // 助记词钱包管理
  addMnemonicWallet: (wallet: MnemonicWallet) => Promise<void>;
  removeMnemonicWallet: (id: string) => Promise<void>;
  addDerivedAccount: (mnemonicId: string, account: MnemonicDerivedAccount) => Promise<void>;
  removeDerivedAccount: (mnemonicId: string, address: string) => Promise<void>;

  // 加载状态
  isLoading: boolean;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

const STORAGE_KEYS = {
  WALLET_MODE: '@wallet_mode',
  CURRENT_ADDRESS: '@current_address',
  ACCOUNTS: '@wallet_accounts',
  MNEMONIC_WALLETS: '@mnemonic_wallets',
};

// 硬件钱包的默认地址
const HARDWARE_WALLET_ADDRESS = '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045';

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
};

interface WalletProviderProps {
  children: ReactNode;
}

export const WalletProvider: React.FC<WalletProviderProps> = ({ children }) => {
  const [walletConnected, setWalletConnected] = useState(false);
  const [walletMode, setWalletModeState] = useState<'hardware' | 'internal'>('hardware');
  const [currentAddress, setCurrentAddressState] = useState<string>(HARDWARE_WALLET_ADDRESS);
  const [accounts, setAccounts] = useState<WalletAccount[]>([]);
  const [mnemonicWallets, setMnemonicWallets] = useState<MnemonicWallet[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // 初始化加载数据
  useEffect(() => {
    loadWalletData();
  }, []);

  const loadWalletData = async () => {
    try {
      const [mode, address, accountsData, mnemonicData] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.WALLET_MODE),
        AsyncStorage.getItem(STORAGE_KEYS.CURRENT_ADDRESS),
        AsyncStorage.getItem(STORAGE_KEYS.ACCOUNTS),
        AsyncStorage.getItem(STORAGE_KEYS.MNEMONIC_WALLETS),
      ]);

      if (mode) {
        setWalletModeState(mode as 'hardware' | 'internal');
      }

      if (address) {
        setCurrentAddressState(address);
      }

      if (accountsData) {
        setAccounts(JSON.parse(accountsData));
      }

      if (mnemonicData) {
        setMnemonicWallets(JSON.parse(mnemonicData));
      }
    } catch (error) {
      console.error('加载钱包数据失败:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const setWalletMode = async (mode: 'hardware' | 'internal') => {
    setWalletModeState(mode);
    await AsyncStorage.setItem(STORAGE_KEYS.WALLET_MODE, mode);

    // 切换到硬件钱包模式时，恢复默认地址
    if (mode === 'hardware') {
      setCurrentAddress(HARDWARE_WALLET_ADDRESS);
    }
  };

  const setCurrentAddress = async (address: string) => {
    setCurrentAddressState(address);
    await AsyncStorage.setItem(STORAGE_KEYS.CURRENT_ADDRESS, address);
  };

  const saveAccounts = async (newAccounts: WalletAccount[]) => {
    setAccounts(newAccounts);
    await AsyncStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(newAccounts));
  };

  const saveMnemonicWallets = async (newWallets: MnemonicWallet[]) => {
    setMnemonicWallets(newWallets);
    await AsyncStorage.setItem(STORAGE_KEYS.MNEMONIC_WALLETS, JSON.stringify(newWallets));
  };

  const addAccount = async (account: WalletAccount) => {
    // 只能添加私钥账户，助记词派生账户通过addDerivedAccount添加
    if (account.type !== 'privateKey') {
      throw new Error('请使用addDerivedAccount添加助记词派生账户');
    }

    // 检查地址是否已存在
    const existingAccount = accounts.find(acc => acc.address.toLowerCase() === account.address.toLowerCase());
    if (existingAccount) {
      throw new Error('该地址已存在');
    }

    const newAccounts = [...accounts, account];
    await saveAccounts(newAccounts);
  };

  const removeAccount = async (address: string) => {
    const newAccounts = accounts.filter(acc => acc.address !== address);
    await saveAccounts(newAccounts);

    // 如果删除的是当前账户，切换到第一个账户或硬件钱包
    if (currentAddress === address) {
      if (newAccounts.length > 0) {
        await setCurrentAddress(newAccounts[0].address);
      } else {
        await setWalletMode('hardware');
      }
    }
  };

  const getAccount = (address: string) => {
    // 先从普通账户中查找
    const account = accounts.find(acc => acc.address === address);
    if (account) return account;

    // 再从助记词派生账户中查找
    for (const wallet of mnemonicWallets) {
      const derivedAccount = wallet.derivedAccounts.find(acc => acc.address === address);
      if (derivedAccount) return derivedAccount;
    }

    return undefined;
  };

  // 添加助记词钱包
  const addMnemonicWallet = async (wallet: MnemonicWallet) => {
    const newWallets = [...mnemonicWallets, wallet];
    await saveMnemonicWallets(newWallets);
  };

  // 删除助记词钱包
  const removeMnemonicWallet = async (id: string) => {
    const wallet = mnemonicWallets.find(w => w.id === id);
    if (!wallet) return;

    // 检查当前地址是否属于该助记词钱包
    const isCurrentInWallet = wallet.derivedAccounts.some(acc => acc.address === currentAddress);
    if (isCurrentInWallet) {
      throw new Error('不能删除当前正在使用的助记词钱包');
    }

    const newWallets = mnemonicWallets.filter(w => w.id !== id);
    await saveMnemonicWallets(newWallets);
  };

  // 添加助记词派生账户
  const addDerivedAccount = async (mnemonicId: string, account: MnemonicDerivedAccount) => {
    const walletIndex = mnemonicWallets.findIndex(w => w.id === mnemonicId);
    if (walletIndex === -1) return;

    const newWallets = [...mnemonicWallets];
    newWallets[walletIndex] = {
      ...newWallets[walletIndex],
      derivedAccounts: [...newWallets[walletIndex].derivedAccounts, account]
    };

    await saveMnemonicWallets(newWallets);
  };

  // 删除助记词派生账户
  const removeDerivedAccount = async (mnemonicId: string, address: string) => {
    const walletIndex = mnemonicWallets.findIndex(w => w.id === mnemonicId);
    if (walletIndex === -1) return;

    // 检查是否为当前账户
    if (currentAddress === address) {
      throw new Error('不能删除当前正在使用的账户');
    }

    const newWallets = [...mnemonicWallets];
    newWallets[walletIndex] = {
      ...newWallets[walletIndex],
      derivedAccounts: newWallets[walletIndex].derivedAccounts.filter(acc => acc.address !== address)
    };

    await saveMnemonicWallets(newWallets);
  };

  // 计算是否有任何钱包
  const hasWallet = accounts.length > 0 || mnemonicWallets.length > 0;

  const value: WalletContextType = {
    walletConnected,
    setWalletConnected,
    walletMode,
    setWalletMode,
    currentAddress,
    setCurrentAddress,
    accounts,
    mnemonicWallets,
    hasWallet,
    addAccount,
    removeAccount,
    getAccount,
    addMnemonicWallet,
    removeMnemonicWallet,
    addDerivedAccount,
    removeDerivedAccount,
    isLoading,
  };

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
};