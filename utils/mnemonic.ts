import { ethers } from 'ethers';
import * as Crypto from 'expo-crypto';

// 生成助记词（12个词）
export async function generateMnemonic(): Promise<string> {
  // 使用 expo-crypto 生成密码学安全的随机字节
  // 16字节 = 128位 = 12个助记词
  const randomBytes = await Crypto.getRandomBytesAsync(16);
  
  // 将 Uint8Array 转换为助记词
  const mnemonic = ethers.Mnemonic.entropyToPhrase(randomBytes);
  
  return mnemonic;
}

// 验证助记词
export function validateMnemonic(mnemonic: string): boolean {
  try {
    // 尝试使用助记词创建钱包，如果成功则说明助记词有效
    ethers.Mnemonic.fromPhrase(mnemonic);
    return true;
  } catch (error) {
    return false;
  }
}

// 从助记词派生账户
export function deriveAccountFromMnemonic(
  mnemonic: string,
  index: number = 0
): { address: string; privateKey: string; derivationPath: string } {
  // 标准以太坊派生路径: m/44'/60'/0'/0/index
  const derivationPath = `m/44'/60'/0'/0/${index}`;
  
  // 创建HD钱包
  const hdNode = ethers.HDNodeWallet.fromMnemonic(
    ethers.Mnemonic.fromPhrase(mnemonic),
    derivationPath
  );
  
  return {
    address: hdNode.address,
    privateKey: hdNode.privateKey,
    derivationPath: derivationPath,
  };
}

// 获取助记词的下一个派生索引
export function getNextDerivationIndex(existingAccounts: Array<{ index: number }>): number {
  if (!existingAccounts.length) return 0;
  
  const maxIndex = Math.max(...existingAccounts.map(acc => acc.index));
  return maxIndex + 1;
}

// 生成助记词钱包ID
export function generateMnemonicWalletId(): string {
  return `mnemonic_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

// 格式化助记词（确保单词之间只有一个空格）
export function formatMnemonic(mnemonic: string): string {
  return mnemonic.trim().split(/\s+/).join(' ');
}

// 将助记词分割成单词数组
export function mnemonicToArray(mnemonic: string): string[] {
  return formatMnemonic(mnemonic).split(' ');
}

// 从单词数组组合成助记词
export function arrayToMnemonic(words: string[]): string {
  return words.filter(word => word.trim()).join(' ');
}