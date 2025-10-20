import Toast from 'react-native-toast-message';

interface ToastOptions {
  title: string;
  message?: string;
  duration?: number;
}

export class ToastManager {
  // 简化的 show 方法，用于向后兼容
  static show(message: string, type: 'success' | 'error' | 'info' = 'info') {
    const options = { title: message };
    switch (type) {
      case 'success':
        this.success(options);
        break;
      case 'error':
        this.error(options);
        break;
      case 'info':
      default:
        this.info(options);
        break;
    }
  }

  static success(options: ToastOptions | string) {
    const opts = typeof options === 'string' ? { title: options } : options;
    console.log('Showing success toast:', opts.title);
    Toast.show({
      type: 'success',
      text1: opts.title,
      text2: opts.message,
      position: 'top',
      visibilityTime: opts.duration || 3000,
      topOffset: 80,
    });
  }

  static error(options: ToastOptions | string) {
    const opts = typeof options === 'string' ? { title: options } : options;
    console.log('Showing error toast:', opts.title);
    Toast.show({
      type: 'error',
      text1: opts.title,
      text2: opts.message,
      position: 'top',
      visibilityTime: opts.duration || 4000,
      topOffset: 80,
    });
  }

  static info(options: ToastOptions | string) {
    const opts = typeof options === 'string' ? { title: options } : options;
    console.log('Showing info toast:', opts.title);
    Toast.show({
      type: 'info',
      text1: opts.title,
      text2: opts.message,
      position: 'top',
      visibilityTime: opts.duration || 3000,
      topOffset: 80,
    });
  }

  // 快捷方法
  static copySuccess(content: string) {
    this.success({
      title: '📋 复制成功',
      message: content,
      duration: 2500,
    });
  }

  static copyError() {
    this.error({
      title: '❌ 复制失败',
      message: '无法复制到剪贴板，请重试',
      duration: 3000,
    });
  }

  static refreshSuccess(network: string) {
    this.success({
      title: '✨ 刷新成功',
      message: `${network} 网络上的所有代币余额已更新`,
      duration: 2500,
    });
  }

  static refreshError() {
    this.error({
      title: '❌ 刷新失败',
      message: '无法更新余额信息，请检查网络连接或稍后重试',
      duration: 4000,
    });
  }
}

// 导出简化的 showToast 函数，用于向后兼容
export const showToast = (type: 'success' | 'error' | 'info', message: string) => {
  ToastManager.show(message, type);
};