import { ethers } from 'ethers';
import * as Crypto from 'expo-crypto';

/**
 * 生成随机私钥
 * 使用设备的加密安全随机数生成器
 */
export async function generatePrivateKey(): Promise<string> {
  // 生成32字节的随机数据
  const randomBytes = await Crypto.getRandomBytesAsync(32);
  
  // 将字节数组转换为十六进制字符串
  const privateKey = '0x' + Array.from(randomBytes)
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('');
  
  return privateKey;
}

/**
 * 验证私钥格式是否有效
 */
export function isValidPrivateKey(privateKey: string): boolean {
  try {
    // 移除0x前缀（如果有）
    const cleanKey = privateKey.startsWith('0x') ? privateKey.slice(2) : privateKey;
    
    // 检查长度（64个十六进制字符 = 32字节）
    if (cleanKey.length !== 64) {
      return false;
    }
    
    // 检查是否为有效的十六进制字符串
    if (!/^[0-9a-fA-F]{64}$/.test(cleanKey)) {
      return false;
    }
    
    // 尝试创建钱包对象来验证
    new ethers.Wallet(privateKey);
    return true;
  } catch {
    return false;
  }
}

/**
 * 从私钥获取地址
 */
export function getAddressFromPrivateKey(privateKey: string): string {
  try {
    const wallet = new ethers.Wallet(privateKey);
    return wallet.address;
  } catch (error) {
    throw new Error('无效的私钥');
  }
}

/**
 * 格式化私钥（确保有0x前缀）
 */
export function formatPrivateKey(privateKey: string): string {
  const cleanKey = privateKey.trim();
  return cleanKey.startsWith('0x') ? cleanKey : '0x' + cleanKey;
}

/**
 * 创建钱包对象
 */
export function createWallet(privateKey: string): ethers.Wallet {
  return new ethers.Wallet(privateKey);
}

/**
 * 生成助记词（可选功能，供后续扩展）
 */
export function generateMnemonic(): string {
  const wallet = ethers.Wallet.createRandom();
  return wallet.mnemonic!.phrase;
}

/**
 * 从助记词恢复钱包（可选功能，供后续扩展）
 */
export function walletFromMnemonic(mnemonic: string, index: number = 0): ethers.HDNodeWallet {
  const path = `m/44'/60'/0'/0/${index}`;
  return ethers.Wallet.fromPhrase(mnemonic, path);
}