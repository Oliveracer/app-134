import { Audio } from 'expo-av';

// 修复：支持多用户独立录音
export default class RecordingManager {
  private static instances = new Map<string, RecordingManager>();
  
  private recording: Audio.Recording | null = null;
  private isRecording: boolean = false;
  private recordingTimer: ReturnType<typeof setInterval> | null = null;
  private recordingTime: number = 0;
  private timeCallback: ((time: number) => void) | null = null;
  private recordingCallback: ((recording: boolean) => void) | null = null;
  private preparing: boolean = false;

  // 为每个用户创建独立实例
  static getInstance(userId: string): RecordingManager {
    if (!RecordingManager.instances.has(userId)) {
      RecordingManager.instances.set(userId, new RecordingManager());
    }
    return RecordingManager.instances.get(userId)!;
  }

  // 清理指定用户的录音实例
  static cleanupUser(userId: string) {
    const instance = RecordingManager.instances.get(userId);
    if (instance) {
      instance.cleanup();
      RecordingManager.instances.delete(userId);
    }
  }

  // 设置回调函数
  setCallbacks(
    timeUpdateCallback: (time: number) => void,
    recordingStateCallback: (isRecording: boolean) => void
  ) {
    this.timeCallback = timeUpdateCallback;
    this.recordingCallback = recordingStateCallback;
  }

  // 开始录音
  async startRecording(): Promise<boolean> {
    try {
      if (this.isRecording || this.preparing) {
        console.log('RecordingManager: 忙碌中，忽略 start');
        return false;
      }
      this.preparing = true;

      await this.resetAllStates();
      await new Promise(r => setTimeout(r, 100));

      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        this.preparing = false;
        return false;
      }

      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });

      this.recording = new Audio.Recording();
      await this.recording.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      await this.recording.startAsync();

      this.isRecording = true;
      this.recordingTime = 0;

      if (this.recordingTimer) { clearInterval(this.recordingTimer); this.recordingTimer = null; }
      this.recordingTimer = setInterval(() => {
        this.recordingTime++;
        this.timeCallback?.(this.recordingTime);
      }, 1000);

      this.recordingCallback?.(true);
      return true;
    } catch (e) {
      await this.resetAllStates();
      return false;
    } finally {
      this.preparing = false;
    }
  }

  // 停止录音（确保无论成功与否都释放）
  async stopRecording(): Promise<string | null> {
    try {
      if (!this.recording) return null;
      await this.recording.stopAndUnloadAsync();
      const uri = this.recording.getURI();
      const finalTime = this.recordingTime;
      return uri && finalTime > 0 ? uri : null;
    } catch (e) {
      return null;
    } finally {
      await this.resetAllStates(); // 总是清理
      this.preparing = false;
    }
  }

  // 新增：完全重置所有状态的函数
  async resetAllStates() {
    console.log('RecordingManager: 重置所有状态...');
    
    // 停止计时器
    if (this.recordingTimer) {
      clearInterval(this.recordingTimer);
      this.recordingTimer = null;
    }
    
    // 重置录音时间
    this.recordingTime = 0;
    
    // 重置录音状态
    this.isRecording = false;
    
    // 清理录音器
    if (this.recording) {
      try {
        await this.recording.stopAndUnloadAsync();
      } catch (error) {
        console.log('RecordingManager: 清理录音器时出错:', error);
      }
      this.recording = null;
    }
    
    // 通知状态变化
    if (this.timeCallback) {
      this.timeCallback(0);
    }
    if (this.recordingCallback) {
      this.recordingCallback(false);
    }
    
    console.log('RecordingManager: 所有状态已重置');
  }

  // 获取当前状态
  getRecordingState() {
    return {
      isRecording: this.isRecording,
      recordingTime: this.recordingTime,
      hasRecording: !!this.recording
    };
  }

  // 清理资源
  async cleanup() {
    await this.resetAllStates();
  }

  // 强制重置录音器状态
  async forceReset() {
    console.log('RecordingManager: 强制重置录音器状态...');
    await this.resetAllStates();
  }
}
