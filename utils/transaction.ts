interface Transaction {
  hash: string;
  blockNumber: number;
  from: string;
  to: string;
  value: string;
  gasPrice: number;
  transactionIndex: number;
  timestamp: number;
  type?: 'sent' | 'received';
}

interface TransactionDetail {
  hash: string;
  blockNumber: number;
  blockHash: string;
  transactionIndex: number;
  from: string;
  to: string;
  value: string;
  gasPrice: number;
  gasLimit: number;
  gasUsed: number | null;
  status: number;
  nonce: number;
  inputData: string;
  block: {
    number: number;
    hash: string;
    timestamp: number;
  };
}

interface TransactionListResponse {
  success: boolean;
  data: {
    address: string;
    transactions: Transaction[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

interface TransactionDetailResponse {
  success: boolean;
  data: TransactionDetail;
}

interface NetworkStats {
  latestBlockNumber: number;
  latestGasPrice: string;
  latestGasPriceRaw: string;
  totalTransactions: number;
  totalAddresses: number;
  blockTimestamp: number;
  description: string;
}

interface NetworkStatsResponse {
  success: boolean;
  data: NetworkStats;
}

export class TransactionService {
  private static baseUrl = 'https://life-mainnet.com/api/v1';

  // 获取地址的交易历史
  static async getAddressTransactions(
    address: string, 
    page: number = 1, 
    limit: number = 20
  ): Promise<TransactionListResponse> {
    // 创建一个简单的超时Promise
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('Request timeout')), 8000); // 8秒超时
    });
    
    try {
      // 使用Promise.race实现超时控制
      const response = await Promise.race([
        fetch(`${this.baseUrl}/addresses/${address}/transactions?page=${page}&limit=${limit}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          }
        }),
        timeoutPromise
      ]) as Response;
      
      if (!response.ok) {
        // 如果是404或500，返回空数据而不是抛出错误
        if (response.status === 404 || response.status === 500) {
          console.log(`交易历史API返回${response.status}，返回空数据`);
          return {
            success: true,
            data: {
              address,
              transactions: [],
              pagination: {
                page: 1,
                limit: 20,
                total: 0,
                totalPages: 0
              }
            }
          };
        }
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      return data;
    } catch (error) {
      // 只记录错误信息，不抛出
      if (error instanceof Error && error.message.includes('timeout')) {
        console.log('获取交易历史超时，返回空数据');
      } else {
        console.log('获取交易历史异常，返回空数据');
      }
      // 对于任何错误，都返回空数据
      return {
        success: true,
        data: {
          address,
          transactions: [],
          pagination: {
            page: 1,
            limit: 20,
            total: 0,
            totalPages: 0
          }
        }
      };
    }
  }

  // 根据交易哈希获取交易详情
  static async getTransactionDetail(hash: string): Promise<TransactionDetailResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/transactions/${hash}`);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('获取交易详情失败:', error);
      throw error;
    }
  }

  // 工具方法：格式化Wei到ETH（保留2位有效数字）
  static formatWeiToEth(wei: string): string {
    try {
      if (!wei) return '0';
      const weiValue = BigInt(wei);
      const ethValue = Number(weiValue) / 1e18;
      if (ethValue === 0) return '0';
      if (ethValue < 0.01) return '<0.01';
      if (ethValue < 1) return ethValue.toFixed(2);
      if (ethValue < 100) return ethValue.toFixed(2);
      return ethValue.toFixed(2);
    } catch {
      return '0';
    }
  }

  // 工具方法：格式化时间戳
  static formatTimestamp(timestamp: number): string {
    if (!timestamp) return '';
    return new Date(timestamp * 1000).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }

  // 工具方法：格式化地址（前6位+后4位）
  static formatAddress(address: string): string {
    if (!address || address.length < 10) return address || '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  }

  // 工具方法：格式化交易哈希（前6位+后4位）
  static formatTxHash(hash: string): string {
    if (!hash || hash.length < 10) return hash || '';
    return `${hash.slice(0, 6)}...${hash.slice(-4)}`;
  }

  // 获取全网统计信息
  static async getNetworkStats(): Promise<NetworkStatsResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/stats/latest`);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('获取全网统计信息失败:', error);
      throw error;
    }
  }

  // 获取所有交易列表（分页）
  static async getAllTransactions(
    page: number = 1,
    limit: number = 20
  ): Promise<TransactionListResponse> {
    try {
      const response = await fetch(
        `${this.baseUrl}/transactions?page=${page}&limit=${limit}`
      );
      
      if (!response.ok) {
        // 如果是500错误，返回空数据而不是抛出错误
        if (response.status === 500) {
          console.log(`交易列表API返回500，返回空数据`);
          return {
            success: true,
            data: {
              address: 'all',
              transactions: [],
              pagination: {
                page: 1,
                limit: 20,
                total: 0,
                totalPages: 0
              }
            }
          };
        }
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      // 转换响应格式以匹配 TransactionListResponse
      return {
        success: data.success,
        data: {
          address: 'all', // 所有交易
          transactions: data.data.transactions,
          pagination: data.data.pagination
        }
      };
    } catch (error) {
      console.log('获取交易列表异常，返回空数据');
      // 返回空数据而不是抛出错误
      return {
        success: true,
        data: {
          address: 'all',
          transactions: [],
          pagination: {
            page: 1,
            limit: 20,
            total: 0,
            totalPages: 0
          }
        }
      };
    }
  }
}

export type { Transaction, TransactionDetail, TransactionListResponse, TransactionDetailResponse, NetworkStats, NetworkStatsResponse };