import React, { useState, useEffect, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, Alert, Image, Modal, ScrollView, InteractionManager } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { SvgUri } from 'react-native-svg';
import { useAppStore } from '../store';
import * as FileSystem from 'expo-file-system';
import RecordingManager from '../utils/recordingManager';
import * as ImagePicker from 'expo-image-picker';
import { ToastManager } from '@/utils/toast';

// 延迟导入Audio模块
let Audio: any = null;

interface GroupChatMessagesProps {
  groupId: string;
  groupName: string;
  onClose: () => void;
}

export const GroupChatMessages: React.FC<GroupChatMessagesProps> = ({ 
  groupId, 
  groupName, 
  onClose 
}) => {
  const { user, token, socket, joinRoom, leaveRoom, sendSocketMessage } = useAppStore();
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [messageText, setMessageText] = useState('');
  const [isVoiceMode, setIsVoiceMode] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [sending, setSending] = useState(false);
  
  // ✅ 新增：追踪正在录音的用户状态
  const [usersRecording, setUsersRecording] = useState<{[userId: string]: {
    username: string;
    avatar?: string;
    startTime: number;
  }}>({});
  
  const flatListRef = useRef<FlatList>(null);
  
  // 移除本地的录音器引用
  // const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // const recordingRef = useRef<Audio.Recording | null>(null);

  // 获取录音器管理器实例
  const recordingManager = useMemo(() => {
    if (user?.id) {
      return RecordingManager.getInstance(String(user.id));
    }
    return null;
  }, [user?.id]);

  // 格式化时间显示
  // 修复时间格式化函数，处理多种时间格式
  const formatTime = (timeString: string) => {
    try {
      // 处理不同的时间格式
      let date: Date;
      
      if (typeof timeString === 'string') {
        // 如果是ISO格式
        if (timeString.includes('T') || timeString.includes('Z')) {
          date = new Date(timeString);
        } else if (timeString.includes('/')) {
          // 处理 2025/8/21 上午10:35:20 格式
          const cleanTime = timeString.replace(/上午|下午/g, '');
          date = new Date(cleanTime);
        } else {
          // 处理 2025-08-21 10:45:40 格式
          date = new Date(timeString);
        }
      } else {
        date = new Date(timeString);
      }
      
      // 检查日期是否有效
      if (isNaN(date.getTime())) {
        console.log('无效的时间格式:', timeString);
        return '刚刚';
      }
      
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      
      if (diffMinutes < 1) {
        return '刚刚';
      } else if (diffMinutes < 60) {
        return `${diffMinutes}分钟前`;
      } else if (diffHours < 24) {
        return `${diffHours}小时前`;
      } else if (diffHours < 48) {
        return '昨天';
      } else {
        // 超过2天显示具体日期
        return date.toLocaleDateString('zh-CN', { 
          month: '2-digit', 
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit'
        });
      }
    } catch (error) {
      console.error('时间格式化错误:', error, '原始时间:', timeString);
      return '刚刚';
    }
  };

  // 请求录音权限
  const requestRecordingPermission = async () => {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('权限不足', '需要录音权限才能使用语音功能');
        return false;
      }
      return true;
    } catch (error) {
      console.error('请求录音权限失败:', error);
      return false;
    }
  };

  // 修复录音重复问题
  const startRecording = async () => {
    try {
      // 设置回调函数
      recordingManager?.setCallbacks(
        (time) => setRecordingTime(time),
        (recording) => setIsRecording(recording)
      );
      
      // 开始录音
      const success = await recordingManager?.startRecording();
      if (!success) {
        Alert.alert('录音失败', '无法开始录音，请重试');
        return;
      }

      // ✅ 新增：广播录音开始状态给群内所有用户
      if (socket && socket.connected && user) {
        const recordingStartData = {
          chatId: groupId,
          userId: user.id,
          username: user.nickname || user.username || '用户',
          avatar: user.avatar,
          status: 'recording-start',
          timestamp: Date.now()
        };
        
        socket.emit('recording-status', recordingStartData);
        console.log('✅ 已广播录音开始状态:', recordingStartData);
      }
    } catch (error) {
      console.error('GroupChat: 开始录音失败:', error);
      Alert.alert('录音失败', '无法开始录音，请重试');
    }
  };

  // 停止录音
  const stopRecording = async () => {
    try {
      // ✅ 新增：广播录音结束状态给群内所有用户
      if (socket && socket.connected && user) {
        const recordingEndData = {
          chatId: groupId,
          userId: user.id,
          username: user.nickname || user.username || '用户',
          status: 'recording-end',
          timestamp: Date.now()
        };
        
        socket.emit('recording-status', recordingEndData);
        console.log('✅ 已广播录音结束状态:', recordingEndData);
      }

      const uri = await recordingManager?.stopRecording();
      if (uri && recordingTime > 0) {
        console.log('GroupChat: 录音完成，时长:', recordingTime, '秒，文件:', uri);
        
        // 发送语音消息
        await sendVoiceMessage(uri, recordingTime);
      }
    } catch (error) {
      console.error('GroupChat: 停止录音失败:', error);
      Alert.alert('录音失败', '录音过程中出现错误');
    }
  };

  // 修复 sendVoiceMessage 函数：先IPFS上传，再展示消息
  const sendVoiceMessage = async (audioUri: string, duration: number) => {
    if (!user?.id) return;
    
    try {
      setSending(true);
      
      // ✅ 第一步：显示上传状态提示
      Alert.alert('上传中', '语音文件正在上传，请稍候...');
      
      // ✅ 第二步：直接上传到IPFS（不创建本地消息）
      const formData = new FormData();
      formData.append('file', {
        uri: audioUri,
        type: 'audio/m4a',
        name: `voice_${Date.now()}.m4a`,
      } as any);
      
      console.log('开始上传语音文件到IPFS...');
      const uploadResponse = await fetch('https://lifechat.life/api/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
        body: formData,
      });

      if (uploadResponse.ok) {
        const uploadResult = await uploadResponse.json();
        const audioUrl = uploadResult.url;
        console.log('语音文件上传成功，IPFS URL:', audioUrl);
        
        // ✅ 第三步：保存到数据库
        const messageResponse = await fetch('https://lifechat.life/api/message/add', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            chat_id: groupId,
            sender_id: user.id,
            text: `[语音消息 ${duration}秒]`,
            message_type: 'voice',
            video_url: audioUrl, // 直接使用IPFS URL
            duration: duration
          })
        });

        if (messageResponse.ok) {
          const result = await messageResponse.json();
          console.log('语音消息保存到数据库成功:', result);
          
          // ✅ 第四步：创建完整的消息对象（使用数据库返回的数据）
          const finalMessage = {
            id: result.id,
            sender_id: user.id,
            nickname: user.nickname || user.username || '我',
            text: `[语音消息 ${duration}秒]`,
            create_time: result.create_time || result.time || new Date().toLocaleString('zh-CN', {
              year: 'numeric',
              month: '2-digit',
              day: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
              hour12: false
            }).replace(/\//g, '-'),
            message_type: 'voice',
            video_url: audioUrl, // 使用IPFS URL
            duration: duration
          };
          
          // ✅ 第五步：添加到本地消息列表（只有一条记录，包含IPFS URL）
          setMessages(prev => [...prev, finalMessage]);
          
          // 滚动到底部
          setTimeout(() => {
            flatListRef.current?.scrollToEnd({ animated: true });
          }, 100);
          
          // ✅ 第六步：通过Socket发送（包含IPFS URL，其他用户可以看到）
          const socketMessage = {
            id: result.id,
            text: `[语音消息 ${duration}秒]`,
            time: result.create_time || result.time || finalMessage.create_time,
            messageType: 'voice',
            sender: user,
            isMe: true,
            video_url: audioUrl, // 使用IPFS URL
            duration: duration
          };
          
          socket?.emit('chat message', { chatId: groupId, message: socketMessage });
          console.log('✅ 语音消息已通过Socket发送:', { chatId: groupId, message: socketMessage });
          
          // ✅ 第七步：显示上传成功提示
          Alert.alert('上传成功', '语音消息已发送！');
        }
        
        // 清理本地临时文件
        try {
          await FileSystem.deleteAsync(audioUri);
          console.log('本地临时录音文件已清理');
        } catch (cleanupError) {
          console.log('清理本地文件失败:', cleanupError);
        }
        
      } else {
        throw new Error('上传语音文件到IPFS失败');
      }
      
    } catch (error) {
      console.error('发送语音消息失败:', error);
      Alert.alert('发送失败', '语音消息发送失败，请重试');
    } finally {
      setSending(false);
    }
  };

  // 修复播放语音消息函数，增加调试信息
  const playVoiceMessage = async (message: any) => {
    try {
      console.log('🎵 准备播放语音消息:', message);
      
      // 优先使用 video_url 字段（IPFS URL），如果没有则使用 audio_uri
      const audioUrl = message.video_url || message.audio_uri;
      
      console.log('🔗 语音文件地址:', audioUrl);
      console.log('📋 消息字段:', {
        video_url: message.video_url,
        audio_uri: message.audio_uri,
        message_type: message.message_type,
        messageType: message.messageType
      });
      
      if (!audioUrl) {
        console.log('⚠️ 语音文件地址无效:', message);
        Alert.alert('播放失败', '语音文件地址无效');
        return;
      }
      
      console.log('🎵 开始播放语音文件:', audioUrl);
      
      // 检查URL格式
      if (audioUrl.startsWith('file://')) {
        // 本地文件，检查是否存在
        try {
          const fileInfo = await FileSystem.getInfoAsync(audioUrl);
          if (!fileInfo.exists) {
            console.log('❌ 本地文件不存在:', audioUrl);
            Alert.alert('播放失败', '语音文件不存在');
            return;
          }
        } catch (error) {
          console.log('❌ 检查本地文件失败:', error);
          Alert.alert('播放失败', '无法访问语音文件');
          return;
        }
      }
      
      // 创建音频对象
      const { sound } = await Audio.Sound.createAsync(
        { uri: audioUrl },
        { shouldPlay: false } // 先不播放，等加载完成
      );
      
      // 设置播放状态监听
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded) {
          if (status.didJustFinish) {
            console.log('✅ 语音播放完成');
            sound.unloadAsync();
          }
        } else if (status.error) {
          console.error('❌ 播放出错:', status.error);
          Alert.alert('播放失败', '播放过程中出现错误');
        }
      });
      
      // 开始播放
      await sound.playAsync();
      console.log('✅ 语音开始播放');
      
    } catch (error: any) {
      console.error('❌ 播放语音失败:', error);
      
      // 根据错误类型给出不同提示
      if (error?.message?.includes('FileNotFoundException')) {
        Alert.alert('播放失败', '语音文件不存在，可能已被删除');
      } else if (error?.message?.includes('ENOENT')) {
        Alert.alert('播放失败', '语音文件路径无效');
      } else {
        Alert.alert('播放失败', '无法播放语音消息');
      }
    }
  };

  // 修改语音消息渲染，确保使用 video_url 字段
  const renderVoiceMessage = (item: any, isMyMessage: boolean) => (
    <View style={[
      styles.messageBubble,
      isMyMessage ? styles.messageBubbleMe : styles.messageBubbleOther
    ]}>
      <TouchableOpacity 
        style={styles.voiceMessageContainer}
        onPress={() => playVoiceMessage(item)} // 传递整个消息对象
      >
        <Ionicons 
          name="play-circle" 
          size={24} 
          color={isMyMessage ? "#fff" : "#8b5cf6"} 
        />
        <View style={styles.voiceMessageInfo}>
          <Text style={[
            styles.voiceMessageText,
            isMyMessage ? styles.voiceMessageTextMe : styles.voiceMessageTextOther
          ]}>
            {item.text}
          </Text>
          <Text style={[
            styles.voiceMessageDuration,
            isMyMessage ? styles.voiceMessageDurationMe : styles.voiceMessageDurationOther
          ]}>
            {item.duration}秒
          </Text>
        </View>
      </TouchableOpacity>
    </View>
  );

  // 修复消息渲染函数，确保样式正确
  const renderMessage = ({ item }: { item: any }) => {
    // ✅ 修复：正确判断是否是我的消息
    const isMyMessage = item.sender_id === user?.id || item.isMe;
    
    // 获取发送者信息
    const sender = item.sender || {
      id: item.sender_id,
      nickname: item.nickname,
      username: item.username,
      avatar: item.avatar
    };
    
    return (
      <View style={[
        styles.messageItem, 
        isMyMessage ? styles.messageItemMe : styles.messageItemOther
      ]}>
        {/* 头像部分 */}
        {isMyMessage && (
          <View style={styles.avatar}>
            {user?.avatar && user.avatar.includes('svg') ? (
              <SvgUri 
                uri={user.avatar}
                width={40}
                height={40}
                style={styles.avatarImage}
              />
            ) : user?.avatar ? (
              <Image 
                source={{ uri: user.avatar }} 
                style={styles.avatarImage}
              />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarText}>
                  {user?.nickname?.charAt(0) || user?.username?.charAt(0) || '我'}
                </Text>
              </View>
            )}
          </View>
        )}

        {!isMyMessage && (
          <View style={styles.avatar}>
            {sender?.avatar && sender.avatar.includes('svg') ? (
              <SvgUri 
                uri={sender.avatar}
                width={40}
                height={40}
                style={styles.avatarImage}
              />
            ) : sender?.avatar ? (
              <Image 
                source={{ uri: sender.avatar }} 
                style={styles.avatarImage}
              />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarText}>
                  {sender?.nickname?.charAt(0) || sender?.username?.charAt(0) || '?'}
                </Text>
              </View>
            )}
          </View>
        )}
        
        <View style={[
          styles.messageContent,
          isMyMessage ? styles.messageContentMe : styles.messageContentOther
        ]}>
          {/* 根据消息类型渲染不同内容 */}
          {item.message_type === 'voice' ? (
            renderVoiceMessage(item, isMyMessage)
          ) : (
            <View style={[
              styles.messageBubble,
              isMyMessage ? styles.messageBubbleMe : styles.messageBubbleOther
            ]}>
              <Text style={[
                styles.messageText,
                isMyMessage ? styles.messageTextMe : styles.messageTextOther
              ]}>
                {item.text || item.content || '消息内容'}
              </Text>
            </View>
          )}
          
          <Text style={[
            styles.messageTime,
            isMyMessage ? styles.messageTimeMe : styles.messageTimeOther
          ]}>
            {formatTime(item.create_time || item.time)}
          </Text>
        </View>
      </View>
    );
  };

  // 加载群聊消息
  const loadGroupMessages = async () => {
    try {
      setLoading(true);
      console.log('加载群聊消息:', groupId);
      
      const response = await fetch(`https://lifechat.life/api/message/list?chatId=${groupId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        console.log('群聊消息数据:', data);
        
        // 确保消息按时间排序（最新的在底部）
        const sortedMessages = data.sort((a: any, b: any) => 
          new Date(a.create_time || a.time).getTime() - new Date(b.create_time || b.time).getTime()
        );
        
        setMessages(sortedMessages);
      } else {
        console.error('获取群聊消息失败:', response.status);
        Alert.alert('错误', '获取群聊消息失败');
      }
    } catch (error) {
      console.error('加载群聊消息错误:', error);
      Alert.alert('错误', '网络错误，请重试');
    } finally {
      setLoading(false);
    }
  };

  // 完全按照前端模式：发送消息
  const handleSendMessage = async () => {
    if (!messageText.trim() || !user?.id) return;
    
    try {
      setSending(true);
      
      // 完全按照前端模式：创建消息对象
      const message = {
        id: `m${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        text: messageText.trim(),
        // ✅ 修复：使用标准时间格式
        time: new Date().toLocaleString('zh-CN', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false
        }).replace(/\//g, '-'),
        messageType: 'text',
        sender: user,
        isMe: true
      };
      
      // 立即添加到本地消息列表
      setMessages(prev => [...prev, message]);
      
      // 清空输入框
      setMessageText('');
      
      // 滚动到底部
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
      
      // 完全按照前端模式：通过Socket发送
      socket?.emit('chat message', { chatId: groupId, message });
      
      console.log('✅ 群聊消息已发送:', { chatId: groupId, message });
      
    } catch (error) {
      console.error('❌ 发送群聊消息失败:', error);
      Alert.alert('发送失败', '消息发送失败，请重试');
    } finally {
      setSending(false);
    }
  };

  // 修改输入区域渲染
  const renderInputArea = () => {
    if (isVoiceMode) {
      return (
        <View style={styles.voiceInputContainer}>
          <TouchableOpacity 
            style={styles.voiceButton}
            onPress={() => setIsVoiceMode(false)}
          >
            {/* 使用正确的图标名称 */}
            <Ionicons name="create-outline" size={24} color="#666" />
          </TouchableOpacity>
          
          {/* 使用 View 包装录音按钮，监听触摸事件 */}
          <TouchableOpacity
            activeOpacity={0.9}
            style={[styles.voiceRecordButton, isRecording && styles.voiceRecordButtonRecording]}
            onPressIn={startRecording}
            onPressOut={stopRecording}
          >
            <Text style={[styles.voiceRecordText, isRecording && styles.voiceRecordTextRecording]}>
              {isRecording ? `录音中 ${recordingTime}s` : '按住说话'}
            </Text>
          </TouchableOpacity>
          
          <View style={styles.voiceButtonPlaceholder} />
        </View>
      );
    } else {
      return (
        <View style={styles.inputContainer}>
          <TouchableOpacity 
            style={styles.voiceButton}
            onPress={() => setIsVoiceMode(true)}
          >
            <Ionicons name="mic" size={24} color="#666" />
          </TouchableOpacity>
          
          <TextInput
            style={styles.textInput}
            placeholder="输入消息..."
            value={messageText}
            onChangeText={setMessageText}
            multiline
            maxLength={500}
          />
          
          <TouchableOpacity 
            style={[
              styles.sendButton, 
              (!messageText.trim() || sending) && styles.sendButtonDisabled
            ]}
            onPress={handleSendMessage}
            disabled={!messageText.trim() || sending}
          >
            <Ionicons 
              name="send" 
              size={24} 
              color={(!messageText.trim() || sending) ? "#ccc" : "#8b5cf6"} 
            />
          </TouchableOpacity>
        </View>
      );
    }
  };

  // ✅ 新增：渲染正在录音的用户状态
  const renderRecordingUsers = () => {
    const recordingUserIds = Object.keys(usersRecording);
    if (recordingUserIds.length === 0) return null;

    return (
      <View style={styles.recordingUsersContainer}>
        {recordingUserIds.map(userId => {
          const userInfo = usersRecording[userId];
          return (
            <View key={userId} style={styles.recordingUserItem}>
              <View style={styles.recordingIndicator}>
                <Ionicons name="mic" size={16} color="#ff4444" />
              </View>
              <Text style={styles.recordingUserText}>
                {userInfo.username} 正在录音...
              </Text>
            </View>
          );
        })}
      </View>
    );
  };

  // 新增：群聊管理相关状态
  const [showGroupSettings, setShowGroupSettings] = useState(false);
  const [groupAvatar, setGroupAvatar] = useState<string>('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  
  // 新增：获取群聊信息
  const fetchGroupInfo = async () => {
    try {
      const response = await fetch(`https://lifechat.life/api/chat/${groupId}/info`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setGroupAvatar(data.avatar || '');
      }
    } catch (error) {
      console.error('获取群聊信息失败:', error);
    }
  };
  
  // 新增：上传群聊头像
  const handleUploadGroupAvatar = async () => {
    if (!token) {
      ToastManager.error({
        title: '请先登录',
        message: '登录后才能修改群头像',
      });
      return;
    }

    try {
      // 请求图片库权限
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        ToastManager.error({
          title: '权限不足',
          message: '需要访问图片库权限才能选择头像',
        });
        return;
      }

      // 打开图片选择器
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        setUploadingAvatar(true);
        
        const imageUri = result.assets[0].uri;
        const imageName = `group_avatar_${Date.now()}.jpg`;
        
        // 创建 FormData
        const formData = new FormData();
        formData.append('file', {
          uri: imageUri,
          type: 'image/jpeg',
          name: imageName,
        } as any);
        
        // 上传到后端 IPFS
        const uploadResponse = await fetch('https://lifechat.life/api/upload', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'multipart/form-data',
          },
          body: formData,
        });

        if (uploadResponse.ok) {
          const uploadResult = await uploadResponse.json();
          const avatarUrl = uploadResult.url;
          
          // 更新群聊头像
          const avatarResponse = await fetch(`https://lifechat.life/api/chat/${groupId}/avatar`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({ 
              avatar: avatarUrl, 
              userId: user?.id 
            })
          });

          if (avatarResponse.ok) {
            setGroupAvatar(avatarUrl);
            ToastManager.success({
              title: '群头像更新成功',
              message: '群聊头像已更新',
            });
          } else {
            throw new Error('更新群头像失败');
          }
        } else {
          const errorData = await uploadResponse.json();
          throw new Error(errorData.error || `上传失败: ${uploadResponse.status}`);
        }
      }
      
    } catch (error) {
      console.error('群头像上传失败:', error);
      ToastManager.error({
        title: '群头像上传失败',
        message: error instanceof Error ? error.message : '网络错误，请重试',
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  // 新增：渲染群聊设置按钮
  const renderGroupSettingsButton = () => (
    <TouchableOpacity
      style={styles.groupSettingsButton}
      onPress={() => setShowGroupSettings(true)}
    >
      <Ionicons name="settings-outline" size={24} color="#8b5cf6" />
    </TouchableOpacity>
  );

  // 新增：渲染群聊设置模态框
  const renderGroupSettingsModal = () => (
    <Modal
      visible={showGroupSettings}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowGroupSettings(false)}>
            <Ionicons name="close" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>群聊设置</Text>
          {renderGroupSettingsButton()}
        </View>
        
        <ScrollView style={styles.settingsContent}>
          {/* 群聊头像设置 */}
          <View style={styles.avatarSection}>
            <Text style={styles.sectionTitle}>群聊头像</Text>
            <TouchableOpacity 
              style={styles.groupAvatarContainer}
              onPress={handleUploadGroupAvatar}
              disabled={uploadingAvatar}
            >
              {groupAvatar ? (
                <Image 
                  source={{ uri: groupAvatar }} 
                  style={styles.groupAvatarImage}
                />
              ) : (
                <Ionicons name="people" size={48} color="#8b5cf6" />
              )}
              {uploadingAvatar && (
                <View style={styles.uploadingOverlay}>
                  <ActivityIndicator size="small" color="#fff" />
                </View>
              )}
            </TouchableOpacity>
            <Text style={styles.changeAvatarText}>
              {uploadingAvatar ? '上传中...' : '点击更换群头像'}
            </Text>
          </View>
          
          {/* 其他群聊设置项可以在这里添加 */}
        </ScrollView>
      </View>
    </Modal>
  );

  // 在现有的 useEffect 中添加Socket消息监听，完全按照前端模式
  // 修复Socket消息监听，确保用户信息完整
  useEffect(() => {
    // Android平台延迟加载Audio模块
    const initializeAudio = async () => {
      if (!Audio && Platform.OS === 'android') {
        const audioModule = await import('expo-av');
        Audio = audioModule.Audio;
      }
    };

    if (Platform.OS === 'android') {
      InteractionManager.runAfterInteractions(() => {
        initializeAudio();
        if (groupId && token) {
          loadGroupMessages();
        }
      });
    } else {
      // iOS直接加载
      if (!Audio) {
        import('expo-av').then(module => {
          Audio = module.Audio;
        });
      }
      if (groupId && token) {
        loadGroupMessages();
      }
    }
    
    // 完全按照前端模式：加入群聊房间
    if (socket && socket.connected) {
      socket.emit('join', groupId);
    } else if (socket) {
      socket.on('connect', () => {
        socket.emit('join', groupId);
      });
    }
    
    // 完全按照前端模式：监听新消息
    const handler = (message: any) => {
      if (message.chatId === groupId) {
        const formattedMessage = {
          id: message.id,
          text: message.text,
          time: message.time,
          messageType: message.messageType || 'text',
          sender: message.sender || {
            id: message.sender_id,
            nickname: message.nickname,
            username: message.username,
            avatar: message.avatar
          },
          isMe: message.sender?.id === user?.id,
          // ✅ 修复：确保所有必要字段都存在
          sender_id: message.sender?.id || message.sender_id,
          nickname: message.sender?.nickname || message.nickname,
          username: message.sender?.username || message.username,
          avatar: message.sender?.avatar || message.avatar,
          message_type: message.messageType || 'text',
          create_time: message.time || message.create_time,
          // ✅ 关键修复：确保语音消息字段正确传递
          video_url: message.video_url || message.audio_uri,
          duration: message.duration
        };
        
        console.log('📨 收到Socket消息:', message);
        console.log('📝 格式化后消息:', formattedMessage);
        
        setMessages(prev => {
          const exists = prev.some(msg => msg.id === formattedMessage.id);
          if (exists) return prev;
          return [...prev, formattedMessage];
        });
      }
    };
    
    socket?.on('chat message', handler);
    
    // ✅ 新增：监听录音状态广播
    const recordingStatusHandler = (data: any) => {
      if (data.chatId === groupId && data.userId !== user?.id) { // 排除自己的录音状态
        console.log('📻 收到录音状态广播:', data);
        
        if (data.status === 'recording-start') {
          setUsersRecording(prev => ({
            ...prev,
            [data.userId]: {
              username: data.username,
              avatar: data.avatar,
              startTime: data.timestamp
            }
          }));
        } else if (data.status === 'recording-end') {
          setUsersRecording(prev => {
            const newState = { ...prev };
            delete newState[data.userId];
            return newState;
          });
        }
      }
    };
    
    socket?.on('recording-status', recordingStatusHandler);
    
    return () => {
      socket?.off('chat message', handler);
      socket?.off('recording-status', recordingStatusHandler);
      socket?.off('connect');
      if (groupId && socket?.connected) {
        socket.emit('leave', groupId);
      }
    };
  }, [groupId, token, socket, user?.id]);

  // 在组件卸载时清理录音资源
  useEffect(() => {
    return () => {
      if (user?.id && recordingManager) {
        RecordingManager.cleanupUser(String(user.id));
      }
    };
  }, [user?.id, recordingManager]);

  // 在现有的useEffect中添加获取群聊信息
  useEffect(() => {
    if (groupId && token) {
      fetchGroupInfo();
    }
  }, [groupId, token]);

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* 移除整个群聊头部，因为齿轮按钮已经移到模态框标题栏了 */}
        
        {/* 消息列表 */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          style={styles.messageList}
          contentContainerStyle={styles.messageListContent}
          onEndReached={() => {
            // 可以在这里添加加载更多消息的逻辑
          }}
          onEndReachedThreshold={0.1}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            loading ? (
              <View style={styles.emptyContainer}>
                <ActivityIndicator size="large" color="#8b5cf6" />
                <Text style={styles.emptyText}>加载消息中...</Text>
              </View>
            ) : (
              <View style={styles.emptyContainer}>
                <Ionicons name="chatbubbles-outline" size={48} color="#ccc" />
                <Text style={styles.emptyText}>暂无消息</Text>
                <Text style={styles.emptySubText}>开始聊天吧！</Text>
              </View>
            )
          }
        />

        {/* 输入区域 */}
        {renderInputArea()}
        
        {/* 群聊设置模态框 */}
        {renderGroupSettingsModal()}
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  messageList: {
    flex: 1,
  },
  messageListContent: {
    padding: 15,
  },
  messageItem: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  messageItemMe: {
    flexDirection: 'row-reverse',
  },
  messageItemOther: {
    flexDirection: 'row',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginHorizontal: 8,
  },
  avatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#8b5cf6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  messageContent: {
    flex: 1,
    maxWidth: '70%',
  },
  messageContentMe: {
    alignItems: 'flex-end',
  },
  messageContentOther: {
    alignItems: 'flex-start',
  },
  senderName: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
    textAlign: 'left',
  },
  senderNameMe: {
    textAlign: 'right',
  },
  senderNameOther: {
    textAlign: 'left',
  },
  messageBubble: {
    padding: 12,
    borderRadius: 18,
    marginBottom: 4,
  },
  messageBubbleMe: {
    backgroundColor: '#8b5cf6',
    alignSelf: 'flex-end',
  },
  messageBubbleOther: {
    backgroundColor: '#fff',
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
  },
  messageTextMe: {
    color: '#fff',
  },
  messageTextOther: {
    color: '#333',
  },
  messageTime: {
    fontSize: 11,
    color: '#999',
    textAlign: 'left',
  },
  messageTimeMe: {
    textAlign: 'right',
  },
  messageTimeOther: {
    textAlign: 'left',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  voiceButton: {
    padding: 10,
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginHorizontal: 10,
    maxHeight: 100,
    fontSize: 16,
  },
  sendButton: {
    padding: 10,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  voiceInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  voiceButtonPlaceholder: {
    width: 50, // 占位符宽度，与喇叭按钮宽度一致
  },
  voiceRecordText: {
    fontSize: 16,
    color: '#666',
  },
  voiceRecordTextRecording: {
    color: '#fff',
  },
  voiceMessageContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    borderRadius: 15,
    backgroundColor: '#8b5cf6',
  },
  voiceMessageInfo: {
    marginLeft: 5,
  },
  voiceMessageText: {
    fontSize: 14,
    color: '#333',
  },
  voiceMessageTextMe: {
    color: '#fff',
  },
  voiceMessageTextOther: {
    color: '#333',
  },
  voiceMessageDuration: {
    fontSize: 12,
    color: '#999',
  },
  voiceMessageDurationMe: {
    color: '#fff',
  },
  voiceMessageDurationOther: {
    color: '#999',
  },
  // 优化语音录制按钮样式
  voiceRecordButton: {
    flex: 1,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 10,
    // 添加触摸反馈样式
    elevation: 2, // Android 阴影
    shadowColor: '#000', // iOS 阴影
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  
  voiceRecordButtonRecording: {
    backgroundColor: '#ff4444',
    // 录音时的触摸反馈
    elevation: 4,
    shadowOpacity: 0.3,
    shadowRadius: 4,
    transform: [{ scale: 1.05 }], // 轻微放大效果
  },

  // ✅ 新增：录音状态显示样式
  recordingUsersContainer: {
    backgroundColor: '#fff8dc',
    borderTopWidth: 1,
    borderTopColor: '#f0e68c',
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  recordingUserItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  recordingIndicator: {
    marginRight: 8,
    backgroundColor: '#ffe4e1',
    borderRadius: 12,
    padding: 4,
  },
  recordingUserText: {
    fontSize: 14,
    color: '#ff4444',
    fontWeight: '600',
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    backgroundColor: '#fff',
    height: 60, // 固定高度
  },
  headerLeft: {
    width: 40, // 占位，保持布局平衡
  },
  headerCenter: {
    flex: 1,
    // 中间区域留空
  },
  headerRight: {
    width: 40, // 占位，保持布局平衡
  },
  groupSettingsButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  settingsContent: {
    flex: 1,
    padding: 20,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  groupAvatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    position: 'relative',
  },
  groupAvatarImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  changeAvatarText: {
    fontSize: 14,
    color: '#666',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  emptySubText: {
    marginTop: 5,
    fontSize: 14,
    color: '#999',
  },
});
