import React, { useState, useRef, useEffect, useCallback } from 'react';
import { StyleSheet, View, TouchableOpacity, Animated, Alert, Modal, ScrollView, TextInput, Text, Image, Platform, InteractionManager } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ThemedText } from '@/components/ThemedText';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CustomButton } from '@/components/CustomButton';
import { formatAddress } from '@/utils/format';
import { ethers } from 'ethers';
import { ToastManager } from '@/utils/toast';
import { useAppStore } from '@/app/(socialtabs)/store';
import { useWallet } from '@/contexts/WalletContext';
import { DiscoverPage } from '@/app/(socialtabs)/pages/DiscoverPage';
import { MePage } from '@/app/(socialtabs)/pages/MePage';
import * as ImagePicker from 'expo-image-picker';
import { SvgUri } from 'react-native-svg';
import { ContactsPage } from '@/app/(socialtabs)/pages/ContactsPage';
import type { ChatSession, Post, User, Message } from '@/app/(socialtabs)/store';
import { ChatsPage } from '@/app/(socialtabs)/pages/ChatsPage';
import { GroupChatMessages } from '@/app/(socialtabs)/components/GroupChatMessages';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import RecordingManager from '@/app/(socialtabs)/utils/recordingManager';
import * as MediaLibrary from 'expo-media-library';


export default function SocialScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const insets = useSafeAreaInsets();
  const { walletMode, currentAddress, getAccount } = useWallet();
  
  // 钱包签名相关状态
  const [showSignModal, setShowSignModal] = useState(false);
  const [signing, setSigning] = useState(false);
  const hasSignedRef = useRef(false);
  
  // 社交功能状态
  const [activeTab, setActiveTab] = useState('chat');
  const [showChatDetail, setShowChatDetail] = useState(false);
  const [showGroupList, setShowGroupList] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showPostDetail, setShowPostDetail] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showUserProfile, setShowUserProfile] = useState(false);
  const [currentPost, setCurrentPost] = useState<Post | null>(null);
  const [messageText, setMessageText] = useState('');
  const [commentText, setCommentText] = useState('');
  
  // 动画值
  const modalOpacity = useRef(new Animated.Value(0)).current;
  const modalScale = useRef(new Animated.Value(0.9)).current;
  
  // 回滚：使用固定的聊天数据
  const [currentChat, setCurrentChat] = useState<any>(null);
  
  // 回滚：使用固定的聊天列表数据
  const fixedChatList = [
    { id: '1', name: '张三', type: 'user', lastMessage: '你好，最近怎么样？', time: '12:30' },
    { id: '2', name: '技术交流群', type: 'group', lastMessage: '李四: 有人知道这个问题怎么解决吗？', time: '昨天' },
    { id: '3', name: '李四', type: 'user', lastMessage: '好的，谢谢！', time: '昨天' },
    { id: '4', name: '游戏群', type: 'group', lastMessage: '王五: 今晚开黑吗？', time: '2天前' }
  ];
  
  // 回滚：使用固定的消息数据
  const fixedMessages = [
    { id: '1', text: '你好！', time: '12:30', isMe: false },
    { id: '2', text: '最近怎么样？', time: '12:31', isMe: true },
    { id: '3', text: '还不错，在忙项目', time: '12:32', isMe: false },
    { id: '4', text: '听起来很有趣111', time: '12:33', isMe: true }
  ];
  
  // 获取距离下次签到的时间
  const getTimeUntilNextSign = () => {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0); // 设置为明天的00:00:00
    
    const diffTime = tomorrow.getTime() - now.getTime();
    const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffTime % (1000 * 60 * 60)) / (1000 * 60));
    
    if (diffHours > 0) {
      return `${diffHours}小时${diffMinutes}分钟`;
    } else {
      return `${diffMinutes}分钟`;
    }
  };
  
  // 页面聚焦时管理状态 - 修改为检查今天是否已签名
  useFocusEffect(
    useCallback(() => {
      const checkAndShowSignModal = async () => {
        if (!hasSignedRef.current) {
          const todaySigned = await checkTodaySigned();
          if (!todaySigned) {
            setShowSignModal(true);
          } else {
            // 今天已经签名，显示提示信息
            hasSignedRef.current = true;
            
            // 显示已签到的提示
            ToastManager.info({
              title: '今日已签到',
              message: `距离下次签到还有 ${getTimeUntilNextSign()}`,
            });
          }
        }
      };
      
      checkAndShowSignModal();
      
      return () => {
        hasSignedRef.current = false;
      };
    }, [currentAddress])
  );
  
  // 显示签名弹窗
  useEffect(() => {
    if (showSignModal) {
      showModalAnimation();
    }
  }, [showSignModal]);
  
  // 弹窗动画
  const showModalAnimation = () => {
    modalOpacity.setValue(0);
    modalScale.setValue(0.9);
    Animated.parallel([
      Animated.timing(modalOpacity, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.spring(modalScale, {
        toValue: 1,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  };
  
  const hideModalAnimation = (callback?: () => void) => {
    Animated.parallel([
      Animated.timing(modalOpacity, {
        toValue: 0,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(modalScale, {
        toValue: 0.9,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start(() => {
      callback && callback();
    });
  };
  
  // 生成签名消息 - 修改为按天生成，但保持时间戳格式
  const generateSignMessage = () => {
    const timestamp = Math.floor(Date.now() / 1000);
    
    return `Welcome-to-LifeChat-time-${timestamp}-address-${currentAddress?.toLowerCase()}`;
  };
  
  // 检查今天是否已经签名
  const checkTodaySigned = async () => {
    try {
      const { StorageManager } = await import('@/app/(socialtabs)/utils/storage');
      const today = new Date().toISOString().split('T')[0];
      const signedDate = await StorageManager.get<string>(`signed_date_${currentAddress?.toLowerCase()}`);
      
      return signedDate === today;
    } catch (error) {
      console.error('检查签名状态失败:', error);
      return false;
    }
  };
  
  // 获取上次签名时间
  const getLastSignedTime = async () => {
    try {
      const { StorageManager } = await import('@/app/(socialtabs)/utils/storage');
      const signedDate = await StorageManager.get<string>(`signed_date_${currentAddress?.toLowerCase()}`);
      
      if (signedDate) {
        const lastSignedDate = new Date(signedDate);
        const now = new Date();
        const diffTime = now.getTime() - lastSignedDate.getTime();
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays === 0) {
          return '今天';
        } else if (diffDays === 1) {
          return '昨天';
        } else {
          return `${diffDays}天前`;
        }
      }
      
      return null;
    } catch (error) {
      console.error('获取上次签名时间失败:', error);
      return null;
    }
  };
  
  // 保存今天的签名状态
  const saveTodaySigned = async () => {
    try {
      const { StorageManager } = await import('@/app/(socialtabs)/utils/storage');
      const today = new Date().toISOString().split('T')[0];
      await StorageManager.set(`signed_date_${currentAddress?.toLowerCase()}`, today);
    } catch (error) {
      console.error('保存签名状态失败:', error);
    }
  };
  
  // 处理签名
  const handleSign = async () => {
    if (!currentAddress || walletMode !== 'internal') {
      return;
    }
    
    setSigning(true);
    
    // 在Android上延迟执行签名操作，避免阻塞Modal渲染
    const performSign = async () => {
      try {
        const account = getAccount(currentAddress);
        if (!account?.privateKey) {
          throw new Error('找不到账户私钥');
        }
        
        const message = generateSignMessage();
        console.log('生成的签名消息:', message); // 添加调试日志
        
        const wallet = new ethers.Wallet(account.privateKey);
        const signature = await wallet.signMessage(message);
        
        console.log('签名成功，开始发送到服务器...'); // 添加调试日志
        
        const response = await fetch('https://lifechat.life/api/user/auth/url-direct-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            address: currentAddress.toLowerCase(), 
            signature: signature, 
            message: message
          })
        });

        console.log('服务器响应状态:', response.status); // 添加调试日志

        if (response.ok) {
          const data = await response.json();
          console.log('登录成功，用户数据:', data); // 添加调试日志
          
          if (!data.user || !data.token) {
            throw new Error('登录信息不完整，请重试');
          }
          
          setUser(data.user);
          setToken(data.token);
          
          // 保存今天的签名状态
          await saveTodaySigned();
          
          ToastManager.success({
            title: '登录成功',
            message: '欢迎回来！今天已签到完成',
          });
          
          hideModalAnimation(() => {
            setShowSignModal(false);
            hasSignedRef.current = true;
          });
          
        } else {
          const errorData = await response.json();
          console.error('服务器错误响应:', errorData); // 添加调试日志
        throw new Error(errorData.error || '登录失败');
      }
      
      } catch (error) {
        console.error('登录失败:', error);
        ToastManager.error({
          title: '登录失败',
          message: error instanceof Error ? error.message : '未知错误',
        });
      } finally {
        setSigning(false);
      }
    };
    
    // Android平台使用InteractionManager，iOS直接执行
    if (Platform.OS === 'android') {
      // 使用setTimeout确保Modal先渲染
      setTimeout(() => {
        InteractionManager.runAfterInteractions(() => {
          performSign();
        });
      }, 100);
    } else {
      // iOS直接执行
      performSign();
    }
  };
  
  // 添加store状态
  const { 
    setUser, 
    setToken, 
    setChatList, 
    setContacts, 
    setMoments, 
    setNotifications,
    setLoading,
    user,
    token,
    isAuthenticated,
    socket,
    joinRoom,
    leaveRoom,
    sendSocketMessage
  } = useAppStore();

  // 在组件顶部添加状态管理
  const [editFormData, setEditFormData] = useState({
    nickname: '',
    username: '',
    avatar: '',
    phone: ''
  });
  const [isEditing, setIsEditing] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // 修改本地状态变量名，避免冲突
  const [localChatList, setLocalChatList] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // 修改加载函数
  const loadChatList = async () => {
    try {
      setIsLoading(true);
      const { fetchChatList } = useAppStore.getState();
      if (user?.id) {
        await fetchChatList(Number(user.id));
      }
    } catch (error) {
      console.error('加载聊天列表失败:', error);
      ToastManager.error({
        title: '加载失败',
        message: '无法加载聊天列表'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // 在 useEffect 中加载数据（在现有的 useEffect 后面添加）
  useEffect(() => {
    if (isAuthenticated && token && user?.id) {
      loadChatList();
    }
  }, [isAuthenticated, token, user?.id]);

  // 添加编辑资料相关的函数
  const handleEditProfileOpen = () => {
    if (isAuthenticated && user) {
      setEditFormData({
        nickname: user.nickname || '',
        username: user.username || '',
        avatar: user.avatar || '',
        phone: user.phone || ''
      });
      setShowEditProfile(true);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setEditFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // 完善头像上传功能
  const handleAvatarUpload = async () => {
    if (!isAuthenticated || !token) {
      ToastManager.error({
        title: '请先登录',
        message: '登录后才能上传头像',
      });
      return;
    }

    try {
      // 修复：正确的权限请求格式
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
        aspect: [1, 1], // 1:1 正方形
        quality: 0.8, // 压缩质量
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        setUploadingAvatar(true);
        
        const imageUri = result.assets[0].uri;
        const imageName = `avatar_${Date.now()}.jpg`;
        
        // 创建 FormData
        const formData = new FormData();
        formData.append('file', {
          uri: imageUri,
          type: 'image/jpeg',
          name: imageName,
        } as any);
        
        // 上传到后端 IPFS
        const response = await fetch('https://lifechat.life/api/upload', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'multipart/form-data',
          },
          body: formData,
        });

        if (response.ok) {
          const responseData = await response.json();
          
          // 修复：加强响应数据校验
          if (!responseData.url) {
            throw new Error('上传成功但未返回文件URL');
          }
          
          // 更新表单数据
          setEditFormData(prev => ({ ...prev, avatar: responseData.url }));
          
          // 修复：立即更新 store 中的用户信息
          setUser({
            ...user,
            avatar: responseData.url
          });

          ToastManager.success({
            title: '头像上传成功',
            message: '头像已上传到 IPFS',
          });
        } else {
          const errorData = await response.json();
          throw new Error(errorData.error || `上传失败: ${response.status}`);
        }
      }
      
    } catch (error) {
      console.error('头像上传失败:', error);
      ToastManager.error({
        title: '头像上传失败',
        message: error instanceof Error ? error.message : '网络错误，请重试',
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  // 添加头像预览功能
  const renderAvatarPreview = () => {
      const currentAvatar = editFormData.avatar || user?.avatar;
  
      if (currentAvatar && 
          currentAvatar !== '' && 
          currentAvatar !== null && 
          currentAvatar !== undefined) {
        // 检查是否是 SVG 格式
        if (currentAvatar.includes('svg')) {
          return (
            <SvgUri 
              uri={currentAvatar}
              width={80}
              height={80}
              style={styles.profileAvatarImage}
              onError={(error) => {
                console.error('SVG头像加载失败:', error);
                setEditFormData(prev => ({ ...prev, avatar: '' }));
              }}
            />
          );
        } else {
          // 普通图片格式
          return (
            <Image 
              source={{ uri: currentAvatar }} 
              style={styles.profileAvatarImage}
              onError={(error) => {
                console.error('头像加载失败:', error);
                setEditFormData(prev => ({ ...prev, avatar: '' }));
              }}
              onLoad={() => {
                console.log('头像加载成功:', currentAvatar);
              }}
            />
          );
        }
      }
      
      return <Ionicons name="person" size={48} color="#8b5cf6" />;
  };

  const handleSaveProfile = async () => {
    if (!isAuthenticated || !token) {
      ToastManager.error({
        title: '请先登录',
        message: '登录后才能保存资料',
      });
      return;
    }

    // 优化：检查所有必填字段
    const nickname = editFormData.nickname.trim();
    const username = editFormData.username.trim();
    const phone = editFormData.phone.trim();

    // 昵称不能为空
    if (!nickname) {
      ToastManager.error({
        title: '昵称不能为空',
        message: '请输入昵称',
      });
      return;
    }

    // 用户名不能为空
    if (!username) {
      ToastManager.error({
        title: '用户名不能为空',
        message: '请输入用户名',
      });
      return;
    }

    // 手机号不能为空
    if (!phone) {
      ToastManager.error({
        title: '手机号不能为空',
        message: '请输入手机号',
      });
      return;
    }

    // 手机号格式验证
    if (!/^1\d{10}$/.test(phone)) {
      ToastManager.error({
        title: '手机号格式不正确',
        message: '请输入正确的手机号',
      });
      return;
    }

    try {
      setIsEditing(true);
      
      const response = await fetch('https://lifechat.life/api/user/update-profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          nickname: nickname,
          username: username,
          avatar: editFormData.avatar,
          phone: phone
        })
      });

      if (response.ok) {
        const updatedUser = await response.json();
        
        // 更新本地状态
        setUser(updatedUser);
        
        ToastManager.success({
          title: '保存成功',
          message: '个人资料已更新',
        });
        
        // 关闭编辑模态框
        setShowEditProfile(false);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || '更新失败');
      }
      
    } catch (error) {
      console.error('更新个人资料失败:', error);
      ToastManager.error({
        title: '保存失败',
        message: error instanceof Error ? error.message : '网络错误，请重试',
      });
    } finally {
      setIsEditing(false);
    }
  };

  // 修改测试函数，先测试基本功能
  const testInfrastructure = async () => {
    console.log('=== 开始测试基础设施 ===');
    
    // 测试1: 基本功能
    try {
      console.log('✅ 按钮点击正常');
      Alert.alert('测试', '按钮点击正常！');
    } catch (error) {
      console.log('❌ 基本功能测试失败:', error);
    }
    
    // 测试2: 存储功能
    try {
      const { StorageManager } = await import('@/app/(socialtabs)/utils/storage');
      await StorageManager.set('test_key', { message: 'Hello World', timestamp: Date.now() });
      const result = await StorageManager.get('test_key');
      console.log('✅ 存储测试成功:', result);
      Alert.alert('存储测试', `存储成功: ${JSON.stringify(result)}`);
    } catch (error) {
      console.log('❌ 存储测试失败:', error);
      Alert.alert('存储测试', `存储失败: ${error}`);
    }
    
    // 测试3: 状态管理
    try {
      const testUser = {
        id: 'test_123',
        address: '0x1234567890abcdef',
        nickname: '测试用户',
        avatar: 'https://api.dicebear.com/7.x/identicon/svg?seed=test',
        phone: '13800138000'
      };
      setUser(testUser);
      setToken('test_token_123');
      console.log('✅ 状态管理测试成功');
      Alert.alert('状态管理测试', '状态设置成功！');
    } catch (error) {
      console.log('❌ 状态管理测试失败:', error);
      Alert.alert('状态管理测试', `状态设置失败: ${error}`);
    }
    
    // 测试4: API连接
    try {
      const { api } = await import('@/app/(socialtabs)/utils/api');
      const response = await api.getMomentList();
      console.log('✅ API连接测试成功:', response);
      Alert.alert('API测试', `API调用成功: ${JSON.stringify(response).substring(0, 100)}...`);
    } catch (error) {
      console.log('❌ API连接测试失败:', error);
      Alert.alert('API测试', `API调用失败: ${error}`);
    }
    
    console.log('=== 基础设施测试完成 ===');

    // 测试5: 权限测试（使用PermissionManager）
    try {
      console.log('开始测试各项权限...');
      
      const { PermissionManager } = await import('@/app/(socialtabs)/utils/permissions');
      const permissions = await PermissionManager.checkAllPermissions();
      console.log('所有权限检查结果:', permissions);
      
      const allGranted = Object.values(permissions).every(Boolean);
      if (allGranted) {
        Alert.alert('权限测试', '所有权限均已获取成功！');
      } else {
        const missingPermissions = Object.entries(permissions)
          .filter(([_, granted]) => !granted)
          .map(([name, _]) => name)
          .join('、');
        
        Alert.alert(
          '权限测试', 
          `以下权限未获取: ${missingPermissions}\n请在设置中开启以使用完整功能`
        );
      }
      
      // 单独测试麦克风权限（更详细的测试）
      console.log('单独测试麦克风权限...');
      const micPermission = await PermissionManager.requestMicrophonePermission();
      console.log('麦克风权限结果:', micPermission);
      Alert.alert(
        '麦克风权限测试', 
        micPermission ? '已获取麦克风权限' : '未获取麦克风权限'
      );
      
      console.log('✅ 权限测试完成');
    } catch (error) {
      console.log('❌ 权限测试失败:', error);
      Alert.alert('权限测试', `权限测试失败: ${error}`);
    }
  };

  // 渲染测试按钮
  const renderTestButton = () => (
    <TouchableOpacity 
      style={styles.testButton}
      onPress={testInfrastructure}
    >
      <Text style={styles.testButtonText}>🧪 测试基础设施</Text>
    </TouchableOpacity>
  );

  // 回滚：简化的聊天页面，使用固定数据
  const renderChatContent = () => {
    if (isLoading) {
      return (
        <View style={styles.loadingContainer}>
          <LoadingSpinner size="large" />
          <Text style={styles.loadingText}>加载聊天列表...</Text>
        </View>
      );
    }
  
    return (
      <ChatsPage 
        onChatPress={async (chat) => {
          console.log('点击聊天:', chat);
          if (chat.is_group) {
            // 群聊：显示群聊消息
            setCurrentChat({
              id: chat.id,
              name: chat.name,
              type: 'group',
              isGroup: true
            });
            setShowChatDetail(true);
          } else {
            // 私聊：创建或获取私聊，然后显示私聊界面
            try {
              const { createPrivateChat } = useAppStore.getState();
              
              // 从私聊ID中提取好友ID
              const friendId = chat.id.replace('private_', '');
              
              // 调用真实的API创建私聊
              const chatId = await createPrivateChat(parseInt(friendId));
              
              // 在创建私聊后添加调试
              console.log('🎯 创建的私聊ID:', chatId);
              console.log(' 好友ID:', friendId);
              console.log(' 期望的聊天ID应该是:', `p34cab1f685604cec9787abcf7dca14e0`);

              // 设置当前聊天
              setCurrentChat({
                id: chatId,
                name: chat.name,
                type: 'private',
                isGroup: false
              });
              
              // 显示私聊界面
              setShowChatDetail(true);
              
              // 加载私聊消息
              await loadPrivateChatMessages(chatId);
              
            } catch (error) {
              console.error('创建私聊失败:', error);
              ToastManager.error({
                title: '创建私聊失败',
                message: error instanceof Error ? error.message : '未知错误'
              });
            }
          }
        }}
      />
    );
  };

  // 渲染社区页面内容
  const renderCommunityContent = () => (
    <DiscoverPage 
      onPostPress={(post) => {
        setCurrentPost(post);
        setShowPostDetail(true);
      }}
    />
  );

  // 渲染我的页面内容
  const renderMeContent = () => (
    <MePage 
      user={user}
      isAuthenticated={isAuthenticated}
      onEditProfilePress={handleEditProfileOpen}
      onLogoutPress={() => {
        Alert.alert(
          '退出登录',
          '确定要退出登录吗？',
          [
            { text: '取消', style: 'cancel' },
            { 
              text: '确定', 
              onPress: () => {
                setUser(null as any);
                setToken(null as any);
                hasSignedRef.current = false;
                setShowSignModal(true);
                ToastManager.success({
                  title: '已退出登录',
                  message: '请重新登录',
                });
              }
            }
          ]
        );
      }}
      onLoginPress={() => {
        hasSignedRef.current = false;
        setShowSignModal(true);
      }}
      // renderTestButton={renderTestButton}
    />
  );

  // 渲染当前选中的页面内容
  const renderContent = () => {
    switch (activeTab) {
      case 'chat':
        return renderChatContent();
      case 'contacts':
        return renderContactsContent();
      case 'community':
        return renderCommunityContent();
      case 'me':
        return renderMeContent();
      default:
        return null;
    }
  };
  // 添加通讯录页面渲染函数
  const renderContactsContent = () => {
    return (
      <ContactsPage 
        onContactPress={(contact) => {
          // 处理好友点击，进入私聊
          console.log('点击好友:', contact);
          setCurrentChat({ name: contact.nickname || contact.username, type: 'user' });
          setShowChatDetail(true);
        }}
        onGroupPress={(group) => {
          // 处理群聊点击，进入群聊
          console.log('点击群聊:', group);
          setCurrentChat({ name: group.name, type: 'group' });
          setShowChatDetail(true);
        }}
      />
    );
  };

  // 添加录音相关状态
  const [isVoiceMode, setIsVoiceMode] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  
  // 移除本地的录音器引用
  // const recordingRef = useRef<Audio.Recording | null>(null);
  // const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // 获取录音器管理器实例
  const recordingManager = RecordingManager.getInstance();

  // 开始录音
  const startRecording = async () => {
    try {
      // 设置回调函数
      recordingManager.setCallbacks(
        (time) => setRecordingTime(time),
        (recording) => setIsRecording(recording)
      );
      
      // 开始录音
      const success = await recordingManager.startRecording();
      if (!success) {
        Alert.alert('录音失败', '无法开始录音，请重试');
      }
    } catch (error) {
      console.error('Social: 开始录音失败:', error);
      Alert.alert('录音失败', '无法开始录音，请重试');
    }
  };

  // 停止录音
  const stopRecording = async () => {
    try {
      const uri = await recordingManager.stopRecording();
      if (uri && recordingTime > 0) {
        console.log('录音完成，时长:', recordingTime, '秒，文件:', uri);
        
        // 发送语音消息
        await sendVoiceMessage(uri, recordingTime);
      }
    } catch (error) {
      console.error('停止录音失败:', error);
      Alert.alert('录音失败', '录音过程中出现错误');
    }
  };

  // 在组件卸载时清理录音资源
  useEffect(() => {
    return () => {
      recordingManager.cleanup();
    };
  }, []);

  // 发送语音消息
  const sendVoiceMessage = async (audioUri: string, duration: number) => {
    if (!user?.id || !currentChat?.id) return;
    
    try {
      console.log('🎤 开始发送语音消息，时长:', duration, '秒');
      
      // 先创建本地语音消息对象
      const newMessage: Message = {
        id: `m${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        chat_id: currentChat.id,
        sender_id: String(user.id),
        text: `[语音消息 ${duration}秒]`,
        message_type: 'voice',
        time: new Date().toISOString(),
        is_me: true,
        is_read: false
      };
      
      // 立即添加到本地消息列表
      setPrivateChatMessages(prev => [...prev, newMessage]);
      
      console.log(' 上传语音文件到IPFS...');
      
      // 上传语音文件到IPFS服务器
      const formData = new FormData();
      formData.append('file', {
        uri: audioUri,
        type: 'audio/m4a',
        name: `voice_${Date.now()}.m4a`,
      } as any);
      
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
        
        console.log('✅ IPFS上传成功，URL:', audioUrl);
        
        // 更新消息的语音URL
        const updatedMessage = { 
          ...newMessage, 
          video_url: audioUrl,
          duration: duration // 添加时长信息
        };
        
        // 更新本地消息列表
        setPrivateChatMessages(prev => prev.map(msg => 
          msg.id === newMessage.id ? updatedMessage : msg
        ));
        
        // 通过Socket发送语音消息
        const { sendSocketMessage } = useAppStore.getState();
        sendSocketMessage(currentChat.id, updatedMessage);
        
        // 保存语音消息到数据库（包含IPFS URL）
        await saveMessageToDatabase(updatedMessage);
        
        console.log('✅ 语音消息发送成功，IPFS URL已保存到数据库');
        
        // 清理本地临时文件
        try {
          await FileSystem.deleteAsync(audioUri);
          console.log('🧹 本地临时文件清理完成');
        } catch (cleanupError) {
          console.log('⚠️ 清理本地文件失败:', cleanupError);
        }
        
      } else {
        const errorData = await uploadResponse.json();
        throw new Error(`IPFS上传失败: ${errorData.error || uploadResponse.status}`);
      }
      
    } catch (error) {
      console.error('❌ 发送语音消息失败:', error);
      Alert.alert('发送失败', '语音消息发送失败，请重试');
    }
  };

  // 播放语音消息
  const playVoiceMessage = async (message: any) => {
    try {
      // 优先使用 video_url 字段（IPFS URL），如果没有则使用 audio_uri
      const audioUrl = message.video_url || message.audio_uri;
      
      if (!audioUrl) {
        // Alert.alert('播放失败', '语音文件地址无效');
        return;
      }
      
      console.log('🎵 开始播放语音文件:', audioUrl);
      console.log(' 消息详情:', {
        id: message.id,
        duration: message.duration,
        text: message.text
      });
      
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
          } else if (status) {
            // console.error('❌ 播放出错:', status);
            // Alert.alert('播放失败', '语音文件播放出错');
          }
          // 移除对正常播放状态的错误判断，避免误报
        }
      });
      
      // 开始播放
      await sound.playAsync();
      console.log('✅ 语音开始播放');
      
    } catch (error) {
      console.error('❌ 播放语音失败:', error);
      Alert.alert('播放失败', '无法播放语音消息，请检查网络连接');
    }
  };

  // 修改私聊输入区域，与群聊录音保持一致
  const renderPrivateChatInput = () => {
    if (isVoiceMode) {
      return (
        <View style={styles.voiceInputContainer}>
          <TouchableOpacity 
            style={styles.voiceButton}
            onPress={() => setIsVoiceMode(false)}
          >
            <Ionicons name="create-outline" size={24} color="#666" />
          </TouchableOpacity>
          
          {/* 使用 TouchableOpacity 替代 View 来更好地处理触摸事件 */}
          <TouchableOpacity 
            style={[
              styles.voiceRecordButton,
              isRecording && styles.voiceRecordButtonRecording
            ]}
            onPressIn={startRecording}
            onPressOut={stopRecording}
            activeOpacity={0.8}
          >
            <Text style={[
              styles.voiceRecordText,
              isRecording && styles.voiceRecordTextRecording
            ]}>
              {isRecording ? `录音中 ${recordingTime}s` : '按住说话'}
            </Text>
          </TouchableOpacity>
          
          <View style={styles.voiceButtonPlaceholder} />
        </View>
      );
    } else {
      return (
        <View style={styles.chatInputContainer}>
          <TouchableOpacity 
            style={styles.voiceButton}
            onPress={() => setIsVoiceMode(true)}
          >
            <Ionicons name="mic" size={24} color="#666" />
          </TouchableOpacity>
          
          <TextInput
            style={styles.messageInput}
            placeholder="输入消息..."
            value={messageText}
            onChangeText={setMessageText}
            multiline
            maxLength={500}
          />
          
          <TouchableOpacity 
            style={[
              styles.sendButton,
              (!messageText.trim()) && styles.sendButtonDisabled
            ]}
            onPress={handleSendPrivateMessage}
            disabled={!messageText.trim()}
          >
            <Ionicons 
              name="send" 
              size={24} 
              color={!messageText.trim() ? "#ccc" : "#8b5cf6"} 
            />
          </TouchableOpacity>
        </View>
      );
    }
  };

  // 修复私聊消息渲染，处理语音消息的时长显示
  const renderPrivateChatMessage = (message: any) => {
    // 统一处理sender_id，确保是字符串
    const messageSenderId = String(message.sender_id || message.sender?.id || '');
    const currentUserId = String(user?.id || '');
    const isMyMessage = messageSenderId === currentUserId;
    
    console.log('渲染消息:', {
      messageId: message.id,
      messageSenderId,
      currentUserId,
      isMyMessage,
      messageType: message.message_type,
      duration: message.duration
    });
    
    if (message.message_type === 'voice') {
      // 从消息文本中提取时长，或者使用duration字段
      let duration = message.duration;
      if (!duration && message.text) {
        const match = message.text.match(/\[语音消息 (\d+)秒\]/);
        duration = match ? match[1] : '未知';
      }
      
      return (
        <View 
          key={message.id} 
          style={[
            styles.messageItem, 
            isMyMessage && styles.messageItemMe
          ]}
        >
          <TouchableOpacity 
            style={[
              styles.voiceMessageWrapper,
              isMyMessage && styles.voiceMessageWrapperMe
            ]}
            onPress={() => playVoiceMessage(message)}
          >
            <View style={styles.voiceIconContainer}>
              <Ionicons 
                name="mic" 
                size={16} 
                color={isMyMessage ? "#8b5cf6" : "#666"} 
              />
            </View>
            <View style={styles.voiceWaveContainer}>
              <View style={[styles.voiceWave, { width: 4, height: 12 }]} />
              <View style={[styles.voiceWave, { width: 4, height: 18 }]} />
              <View style={[styles.voiceWave, { width: 4, height: 24 }]} />
              <View style={[styles.voiceWave, { width: 4, height: 16 }]} />
              <View style={[styles.voiceWave, { width: 4, height: 20 }]} />
            </View>
            <Text style={[
              styles.voiceDuration,
              isMyMessage && styles.voiceDurationMe
            ]}>
              {duration}"
            </Text>
          </TouchableOpacity>
          <Text style={[
            styles.messageTime,
            isMyMessage && styles.messageTimeMe
          ]}>
            {new Date(message.time).toLocaleTimeString()}
          </Text>
        </View>
      );
    }
    
    // 普通文本消息保持不变...
    return (
      <View 
        key={message.id} 
        style={[
          styles.messageItem, 
          isMyMessage && styles.messageItemMe
        ]}
      >
        <Text style={[
          styles.messageText,
          isMyMessage && styles.messageTextMe
        ]}>
          {message.text}
        </Text>
        <Text style={[
          styles.messageTime,
          isMyMessage && styles.messageTimeMe
        ]}>
          {new Date(message.time).toLocaleTimeString()}
        </Text>
      </View>
    );
  };

  // 修改私聊界面，使用新的输入区域
  const renderChatDetail = () => {
    if (!currentChat) return null;
    
    if (currentChat.isGroup) {
      // 群聊：显示群聊消息
      return (
        <Modal
          visible={showChatDetail}
          animationType="slide"
          presentationStyle="pageSheet"
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setShowChatDetail(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>{currentChat?.name || '群聊'}</Text>
              {/* 在群聊名字右边添加齿轮设置按钮 */}
              <TouchableOpacity
                style={styles.groupSettingsButton}
                onPress={() => {
                  // 打开群聊设置模态框
                  setShowGroupSettings(true);
                }}
              >
                <Ionicons name="settings-outline" size={24} color="#8b5cf6" />
              </TouchableOpacity>
            </View>
            
            {/* 群聊消息内容 */}
            <GroupChatMessages 
              groupId={currentChat?.id}
              groupName={currentChat?.name}
              onClose={() => setShowChatDetail(false)}
            />
          </View>
        </Modal>
      );
    } else {
      // 私聊：显示私聊界面
      return (
        <Modal
          visible={showChatDetail}
          animationType="slide"
          presentationStyle="pageSheet"
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setShowChatDetail(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>{currentChat?.name || '聊天'}</Text>
              <View style={{ width: 24 }} />
            </View>
            
            {/* 私聊消息列表 */}
            <ScrollView style={styles.chatMessages}>
              {privateChatMessages.length > 0 ? (
                privateChatMessages.map((message) => renderPrivateChatMessage(message))
              ) : (
                <Text style={styles.noMessagesText}>暂无消息</Text>
              )}
            </ScrollView>
            
            {/* 私聊输入框 - 使用新的语音输入功能 */}
            {renderPrivateChatInput()}
          </View>
        </Modal>
      );
    }
  };
  
  // 修复：确保模态框关闭时重置相关状态
  const handleCloseChatDetail = () => {
    setShowChatDetail(false);
    setCurrentChat(null); // 重置当前聊天
    setMessageText(''); // 清空消息输入
  };

  // 在组件中添加私聊消息加载函数
  const loadPrivateChatMessages = async (chatId: string) => {
    try {
      const { getMessageList } = useAppStore.getState();
      const messages = await getMessageList(chatId);
      
      console.log('获取到的消息:', messages); // 调试日志
      
      // 直接更新本地状态
      setPrivateChatMessages(messages);
    } catch (error) {
      console.error('加载私聊消息失败:', error);
      ToastManager.error({
        title: '加载消息失败',
        message: error instanceof Error ? error.message : '未知错误'
      });
    }
  };

  // 在组件顶部添加私聊消息状态
  const [privateChatMessages, setPrivateChatMessages] = useState<Message[]>([]);

  // 加载上次签到时间
  useEffect(() => {
    const fetchLastSignedTime = async () => {
      const time = await getLastSignedTime();
      setLastSignedTime(time);
    };
    fetchLastSignedTime();
  }, []);
  
  // 更新下次签到时间
  useEffect(() => {
    const updateTime = () => {
      setTimeUntilNext(getTimeUntilNextSign());
    };
    
    updateTime();
    const interval = setInterval(updateTime, 60000); // 每分钟更新一次
    
    return () => clearInterval(interval);
  }, []);

  // 在 useEffect 中优化Socket消息处理
  useEffect(() => {
    if (showChatDetail && currentChat && !currentChat.isGroup && socket) {
      // 加入私聊房间
      joinRoom(currentChat.id);
      
      // 监听新消息（完全按照前端模式）
      const handleNewMessage = (data: any) => {
        console.log(' 收到Socket消息:', data);
        
        // 检查是否是当前聊天的消息
        if (data.chatId === currentChat.id || data.chat_id === currentChat.id) {
          // 按照前端模式处理消息
          const formattedMessage = {
            id: data.id || data.message?.id || `m${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            chat_id: currentChat.id,
            sender_id: data.sender?.id || data.message?.sender?.id || data.sender_id,
            text: data.text || data.message?.text || data.text,
            message_type: data.messageType || data.message?.messageType || data.message_type || 'text',
            time: data.time || data.message?.time || data.create_time || new Date().toISOString(),
            is_me: (data.sender?.id || data.message?.sender?.id || data.sender_id) === user?.id,
            is_read: false,
            // 语音消息特殊处理
            video_url: data.video_url || data.message?.video_url,
            audio_uri: data.audio_uri || data.message?.audio_uri
          };
          
          console.log('✅ 格式化后的消息:', formattedMessage);
          
          // 检查消息是否已存在
          setPrivateChatMessages(prev => {
            const exists = prev.some(msg => msg.id === formattedMessage.id);
            if (exists) {
              console.log('⏭️ 消息已存在，跳过:', formattedMessage.id);
              return prev;
            }
            console.log('➕ 添加新消息:', formattedMessage);
            return [...prev, formattedMessage];
          });
        }
      };
      
      socket.on('chat message', handleNewMessage);
      
      return () => {
        socket.off('chat message', handleNewMessage);
        leaveRoom(currentChat.id);
      };
    }
  }, [showChatDetail, currentChat, socket, user?.id]);

  // 修复 handleSendPrivateMessage 方法，添加数据库保存
  const handleSendPrivateMessage = async () => {
    if (messageText.trim() && currentChat?.id) {
      try {
        // 生成完全唯一的ID
        const uniqueId = `m${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        // 创建消息对象
        const message = {
          id: uniqueId,
          text: messageText.trim(),
          time: new Date().toISOString(),
          messageType: 'text',
          sender: user,
          isMe: true
        };
        
        // 添加到本地列表（乐观更新）
        const localMessage = {
          id: message.id,
          chat_id: currentChat.id,
          sender_id: String(user?.id || ''),
          text: message.text,
          message_type: 'text',
          time: message.time,
          is_me: true,
          is_read: false
        };
        
        setPrivateChatMessages(prev => [...prev, localMessage]);
        
        // 通过 Socket 发送消息
        const { sendSocketMessage } = useAppStore.getState();
        sendSocketMessage(currentChat.id, message);
        
        // 保存消息到数据库
        await saveMessageToDatabase(localMessage);
        
        // 清空输入框
        setMessageText('');
        
        console.log('✅ 私聊消息已发送并保存到数据库');
        
      } catch (error) {
        console.error('❌ 发送消息失败:', error);
        Alert.alert('发送失败', '消息发送失败，请重试');
      }
    }
  };

  // 添加保存消息到数据库的函数
  const saveMessageToDatabase = async (message: any) => {
    try {
      if (!token || !user?.id) {
        throw new Error('用户未登录');
      }
      
      console.log('💾 保存消息到数据库:', message);
      
      // 构建请求体，根据消息类型包含不同字段
      const requestBody: any = {
        chat_id: message.chat_id,
        sender_id: message.sender_id,
        text: message.text,
        type: message.message_type,
        message_type: message.message_type,
        create_time: message.time
      };
      
      // 如果是语音消息，添加IPFS URL
      if (message.message_type === 'voice') {
        if (message.video_url) {
          requestBody.video_url = message.video_url;
          console.log('🎵 语音消息包含IPFS URL:', message.video_url);
        } else {
          console.warn('⚠️ 语音消息缺少IPFS URL');
        }
      }
      
      const response = await fetch('https://lifechat.life/api/message/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(requestBody)
      });
      
      if (response.ok) {
        const result = await response.json();
        console.log('✅ 消息保存成功:', result);
        
        // 更新本地消息的ID为服务器返回的ID
        if (result.id) {
          setPrivateChatMessages(prev => prev.map(msg => 
            msg.id === message.id ? { ...msg, id: result.id } : msg
          ));
        }
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || `保存失败: ${response.status}`);
      }
      
    } catch (error) {
      console.error('❌ 保存消息到数据库失败:', error);
      // 不显示错误提示，避免影响用户体验
    }
  };

  // 添加HTTP备份发送方法
  const sendMessageViaHTTP = async (message: any) => {
    try {
      console.log('使用HTTP备份发送消息');
      
      const response = await fetch('https://lifechat.life/api/message/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          chat_id: currentChat?.id,
          sender_id: user?.id,
          text: message.text,
          type: 'text'
        })
      });
      
      if (response.ok) {
        console.log('✅ HTTP发送成功');
        Alert.alert('发送成功', '消息已通过HTTP发送');
      } else {
        console.log('❌ HTTP发送失败');
        Alert.alert('发送失败', '所有发送方式都失败了');
      }
    } catch (error) {
      console.error('HTTP发送失败:', error);
      Alert.alert('发送失败', '网络错误，请检查连接');
    }
  };

  // 在组件顶部添加群聊头像修改相关状态
  const [showGroupAvatarEdit, setShowGroupAvatarEdit] = useState(false);
  const [uploadingGroupAvatar, setUploadingGroupAvatar] = useState(false);

  // 新增：群聊头像上传功能
  const handleGroupAvatarUpload = async () => {
    if (!isAuthenticated || !token || !currentChat?.id) {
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
        aspect: [1, 1], // 1:1 正方形
        quality: 0.8, // 压缩质量
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        setUploadingGroupAvatar(true);
        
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
          const avatarResponse = await fetch(`https://lifechat.life/api/chat/${currentChat.id}/avatar`, {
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
            // 更新本地状态
            setCurrentChat((prev: any) => ({
              ...prev,
              avatar: avatarUrl
            }));
            
            ToastManager.success({
              title: '群头像更新成功',
              message: '群聊头像已更新',
            });
            
            // 关闭修改头像页面
            setShowGroupAvatarEdit(false);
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
      setUploadingGroupAvatar(false);
    }
  };

  // 在组件顶部添加群聊设置相关状态
  const [showGroupSettings, setShowGroupSettings] = useState(false);

  // 在组件顶部添加群聊二维码相关状态
  const [showGroupQRCode, setShowGroupQRCode] = useState(false);
  const [groupQRCodeData, setGroupQRCodeData] = useState('');
  const [isGeneratingQRCode, setIsGeneratingQRCode] = useState(false); // 新增：二维码生成加载状态

  // 新增：生成群聊二维码数据 - 调用后端API
  const generateGroupQRCode = async (chatId: string, chatName: string) => {
    if (!isAuthenticated || !token) {
      Alert.alert('请先登录', '登录后才能生成二维码');
      return;
    }

    try {
      setIsGeneratingQRCode(true);
      console.log('🎯 开始生成二维码，参数:', { chatId, chatName });
      
      // 构建二维码数据
      const qrData = {
        type: 'group_join',
        chatId: chatId,
        chatName: chatName,
        timestamp: Date.now(),
      };
      
      console.log(' 二维码数据:', qrData);
      console.log(' 用户Token:', token ? '已设置' : '未设置');
      
      // 调用后端API生成二维码
      const response = await fetch('https://lifechat.life/api/qrcode/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          text: JSON.stringify(qrData),
          type: 'json'
        })
      });

      console.log('📡 API响应状态:', response.status);
      console.log(' API响应头:', response.headers);

      if (response.ok) {
        const result = await response.json();
        console.log('✅ API响应数据:', result);
        
        if (result.success && result.qrcode) {
          console.log('🎉 二维码生成成功，base64长度:', result.qrcode.length);
          console.log('🎉 二维码数据前100字符:', result.qrcode.substring(0, 100));
          
          // 检查qrcode数据格式
          if (result.qrcode.startsWith('data:image/')) {
            console.log('✅ qrcode数据格式正确，包含完整前缀');
            // 直接使用返回的完整数据，不需要额外添加前缀
            setGroupQRCodeData(result.qrcode);
          } else {
            console.log('⚠️ qrcode数据格式不完整，需要添加前缀');
            // 如果没有前缀，则添加
            setGroupQRCodeData(`data:image/png;base64,${result.qrcode}`);
          }
          
          setShowGroupQRCode(true);
          Alert.alert('生成成功', '群聊二维码已生成');
        } else {
          console.error('❌ API返回失败:', result);
          throw new Error(result.error || '二维码生成失败');
        }
      } else {
        const errorData = await response.json();
        console.error('❌ API错误响应:', errorData);
        throw new Error(errorData.error || `生成失败: ${response.status}`);
      }
      
    } catch (error) {
      console.error('❌ 生成二维码失败:', error);
      Alert.alert('生成失败', error instanceof Error ? error.message : '网络错误，请重试');
    } finally {
      setIsGeneratingQRCode(false);
      console.log('�� 二维码生成流程结束');
    }
  };

  // 新增：分享群聊二维码 - 移除Toast提示
  const shareGroupQRCode = async () => {
    if (!currentChat?.id || !currentChat?.name) {
      Alert.alert('分享失败', '群聊信息不完整');
      return;
    }

    try {
      console.log('🚀 开始分享群聊二维码');
      // 直接调用API生成二维码，不显示Toast
      await generateGroupQRCode(currentChat.id, currentChat.name);
    } catch (error) {
      console.error('生成二维码失败:', error);
      Alert.alert('生成失败', error instanceof Error ? error.message : '无法生成群聊二维码');
    }
  };

  // 修改：显示二维码扫描选择器
  const showQRCodeScannerOptions = () => {
    Alert.alert(
      '选择二维码',
      '请选择获取二维码的方式',
      [
        { text: '取消', style: 'cancel' },
        { 
          text: '拍照扫描', 
          onPress: () => scanQRCodeWithCamera()
        },
        { 
          text: '从相册选择', 
          onPress: () => selectQRCodeFromGallery()
        }
      ]
    );
  };

  // 新增：使用相机扫描二维码
  const scanQRCodeWithCamera = async () => {
    try {
      // 请求相机权限
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      
      if (status !== 'granted') {
        ToastManager.error({
          title: '权限不足',
          message: '需要相机权限才能拍照扫描二维码',
        });
        return;
      }

      // 打开相机拍照
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 1,
        aspect: [1, 1], // 正方形比例，适合二维码
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const imageUri = result.assets[0].uri;
        
        // 拍照完成后直接处理二维码识别
        await processQRCodeImage(imageUri);
      }
    } catch (error) {
      console.error('相机扫描失败:', error);
      ToastManager.error({
        title: '拍照失败',
        message: '无法使用相机，请重试',
      });
    }
  };

  // 修改：从相册选择二维码图片
  const selectQRCodeFromGallery = async () => {
    try {
      // 请求图片库权限
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        ToastManager.error({
          title: '权限不足',
          message: '需要访问图片库权限才能选择二维码图片',
        });
        return;
      }

      // 打开图片选择器
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 1,
        allowsMultipleSelection: false,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const imageUri = result.assets[0].uri;
        
        // 选择完成后直接处理二维码识别
        await processQRCodeImage(imageUri);
      }
    } catch (error) {
      console.error('选择二维码图片失败:', error);
      ToastManager.error({
        title: '选择失败',
        message: '无法选择图片，请重试',
      });
    }
  };

  // 新增：统一的二维码图片处理函数 - 增强调试信息
  const processQRCodeImage = async (imageUri: string) => {
    try {
      console.log(' 开始处理二维码图片:', imageUri);
      
      // 显示处理中的提示
      ToastManager.info({
        title: '正在处理',
        message: '正在识别二维码，请稍候...',
      });

      // 第一步：上传图片到IPFS
      console.log('📤 第一步：上传图片到IPFS...');
      const formData = new FormData();
      formData.append('file', {
        uri: imageUri,
        type: 'image/jpeg',
        name: `qr_code_${Date.now()}.jpg`,
      } as any);
      
      const uploadResponse = await fetch('https://lifechat.life/api/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
        body: formData,
      });

      if (!uploadResponse.ok) {
        throw new Error('图片上传失败');
      }

      const uploadResult = await uploadResponse.json();
      const ipfsUrl = uploadResult.url;
      console.log('✅ 图片上传成功，IPFS URL:', ipfsUrl);

      // 等待一小段时间，确保IPFS同步
      console.log('⏳ 等待IPFS同步...');
      await new Promise(resolve => setTimeout(resolve, 2000));

      // 第二步：调用你的后端API进行二维码识别
      console.log('🔍 第二步：调用二维码识别API...');
      console.log('📡 请求参数:', { qrcodeUrl: ipfsUrl });
      
      const qrCodeResponse = await fetch('https://lifechat.life/api/qrcode/parse', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          qrcodeUrl: ipfsUrl,
        }),
      });

      console.log(' 二维码识别API响应状态:', qrCodeResponse.status);
      console.log('📡 二维码识别API响应头:', qrCodeResponse.headers);

      if (!qrCodeResponse.ok) {
        const errorText = await qrCodeResponse.text();
        console.error('❌ 二维码识别API调用失败:', errorText);
        throw new Error(`二维码识别API调用失败: ${qrCodeResponse.status} - ${errorText}`);
      }

      const qrResult = await qrCodeResponse.json();
      console.log('✅ 二维码识别API响应数据:', qrResult);

      if (qrResult.success && qrResult.parsedContent) {
        // 解析二维码内容
        const qrContent = qrResult.parsedContent;
        console.log('🎯 解析到的二维码内容:', qrContent);
        
        try {
          // 尝试解析JSON格式的二维码数据
          const qrData = JSON.parse(qrContent);
          console.log('✅ 二维码JSON解析成功:', qrData);
          
          if (qrData.type === 'group_join') {
            // 显示识别结果
            Alert.alert(
              '二维码识别成功',
              `群聊名称: ${qrData.chatName}\n群聊ID: ${qrData.chatId}\n是否要加入该群聊？`,
              [
                { text: '取消', style: 'cancel' },
                { 
                  text: '加入群聊', 
                  onPress: () => {
                    // 调用实际的加入群聊API
                    handleJoinGroupFromQR(qrData);
                  }
                }
              ]
            );
          } else {
            ToastManager.error({
              title: '无效二维码',
              message: '这不是一个有效的群聊二维码',
            });
          }
        } catch (parseError) {
          console.error('❌ JSON解析失败:', parseError);
          // 如果不是JSON格式，可能是其他类型的二维码
          ToastManager.info({
            title: '识别成功',
            message: `二维码内容: ${qrContent}`,
          });
        }
      } else {
        console.error('❌ 二维码识别失败，响应数据:', qrResult);
        throw new Error('二维码识别失败');
      }
      
    } catch (error) {
      console.error('❌ 二维码识别失败:', error);
      ToastManager.error({
        title: '识别失败',
        message: error instanceof Error ? error.message : '网络错误，请重试',
      });
    }
  };

  // 新增：处理从二维码加入群聊
  const handleJoinGroupFromQR = async (qrData: any) => {
    if (!isAuthenticated || !token || !user?.id) {
      ToastManager.error({
        title: '请先登录',
        message: '登录后才能加入群聊',
      });
      return;
    }

    try {
      // 显示加入中的提示
      ToastManager.info({
        title: '正在加入',
        message: `正在加入群聊: ${qrData.chatName}`,
      });

      // 调用加入群聊API
      const response = await fetch('https://lifechat.life/api/chat/group/join', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          chatId: qrData.chatId,
          userId: user.id,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        
        ToastManager.success({
          title: '加入成功',
          message: `已成功加入群聊: ${qrData.chatName}`,
        });

        // 可以在这里刷新群聊列表或跳转到群聊页面
        // 例如：关闭当前页面，跳转到群聊
        // setShowChatDetail(false);
        // 然后跳转到群聊页面
        
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || '加入群聊失败');
      }
      
    } catch (error) {
      console.error('加入群聊失败:', error);
      ToastManager.error({
        title: '加入失败',
        message: error instanceof Error ? error.message : '网络错误，请重试',
      });
    }
  };



  // ... existing code ...

  // 在组件顶部添加保存相关状态
  const [isSavingQRCode, setIsSavingQRCode] = useState(false);

  // ... existing code ...

  // 新增：保存二维码到相册功能
  const saveQRCodeToAlbum = async () => {
    if (!groupQRCodeData) {
      Alert.alert('保存失败', '没有可保存的二维码');
      return;
    }

    try {
      // 请求相册权限
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('权限不足', '需要相册权限才能保存图片');
        return;
      }

      setIsSavingQRCode(true);
      
      console.log('💾 开始保存二维码到相册...');
      
      // 创建临时文件路径
      const tempDir = FileSystem.cacheDirectory;
      const fileName = `qrcode_${Date.now()}.png`;
      const filePath = `${tempDir}${fileName}`;
      
      console.log(' 临时文件路径:', filePath);
      
      // 将base64数据写入临时文件
      // 移除data:image/png;base64,前缀，只保留base64数据
      const base64Data = groupQRCodeData.replace('data:image/png;base64,', '');
      
      await FileSystem.writeAsStringAsync(filePath, base64Data, {
        encoding: FileSystem.EncodingType.Base64,
      });
      
      console.log('✅ 临时文件写入成功');
      
      // 保存到相册
      const asset = await MediaLibrary.saveToLibraryAsync(filePath);
      
      console.log('✅ 保存到相册成功，资产ID:', asset);
      
      // 清理临时文件
      try {
        await FileSystem.deleteAsync(filePath);
        console.log('🧹 临时文件清理完成');
      } catch (cleanupError) {
        console.log('⚠️ 清理临时文件失败:', cleanupError);
      }
      
      Alert.alert('保存成功', '二维码已保存到相册');
      
    } catch (error) {
      console.error('❌ 保存二维码失败:', error);
      Alert.alert('保存失败', error instanceof Error ? error.message : '保存过程中出现错误');
    } finally {
      setIsSavingQRCode(false);
    }
  };

  // ... existing code ...

  // 修改：群聊二维码显示模态框 - 添加保存功能
  <Modal
    visible={showGroupQRCode}
    transparent
    animationType="fade"
    onRequestClose={() => setShowGroupQRCode(false)}
  >
    <View style={styles.qrCodeModalOverlay}>
      <View style={styles.qrCodeModalContent}>
        <View style={styles.qrCodeModalHeader}>
          <Text style={styles.qrCodeModalTitle}>群聊入群码</Text>
          <TouchableOpacity 
            onPress={() => setShowGroupQRCode(false)}
            style={styles.qrCodeModalCloseButton}
          >
            <Ionicons name="close" size={24} color="#333" />
          </TouchableOpacity>
        </View>
        
        <View style={styles.qrCodeContainer}>
          {isGeneratingQRCode ? (
            // 加载状态
            <View style={styles.qrCodeLoadingContainer}>
              <LoadingSpinner size="large" />
              <Text style={styles.qrCodeLoadingText}>正在生成二维码...</Text>
              <Text style={styles.qrCodeLoadingSubText}>请稍候，这可能需要几秒钟</Text>
            </View>
          ) : groupQRCodeData ? (
            // 显示实际的二维码图片
            <View style={styles.qrCodeImageContainer}>
              <Image 
                source={{ 
                  uri: groupQRCodeData
                }} 
                style={styles.qrCodeImage}
                resizeMode="contain"
                onLoad={() => console.log('✅ 二维码图片加载成功')}
                onError={(error) => {
                  console.error('❌ 二维码图片加载失败:', error);
                  console.error('❌ 图片URI长度:', groupQRCodeData.length);
                  console.error('❌ 图片URI前100字符:', groupQRCodeData.substring(0, 100));
                }}
              />
              <Text style={styles.qrCodeSuccessText}>✅ 二维码生成成功</Text>
              <Text style={styles.qrCodeDataInfo}>
                数据长度: {groupQRCodeData.length} 字符
              </Text>
              <Text style={styles.qrCodeDataInfo}>
                格式: {groupQRCodeData.startsWith('data:image/') ? '完整URI' : '仅base64'}
              </Text>
              {/* 添加调试信息，但限制显示长度 */}
              <Text style={styles.qrCodeDataInfo}>
                预览: {groupQRCodeData.substring(0, 50)}...
              </Text>
            </View>
          ) : (
            // 默认状态
            <View style={styles.qrCodePlaceholder}>
              <Ionicons name="qr-code" size={120} color="#8b5cf6" />
              <Text style={styles.qrCodePlaceholderText}>点击生成二维码</Text>
              <Text style={styles.qrCodePlaceholderSubText}>生成后可分享给好友</Text>
            </View>
          )}
        </View>
        
        {!isGeneratingQRCode && groupQRCodeData && (
          <View style={styles.qrCodeActions}>
            <TouchableOpacity 
              style={[
                styles.qrCodeActionButton,
                isSavingQRCode && styles.qrCodeActionButtonDisabled
              ]}
              onPress={saveQRCodeToAlbum}
              disabled={isSavingQRCode}
            >
              {isSavingQRCode ? (
                <View style={styles.qrCodeActionButtonLoading}>
                  <LoadingSpinner size="small" />
                  <Text style={styles.qrCodeActionButtonText}>保存中...</Text>
                </View>
              ) : (
                <>
                  <Ionicons name="download-outline" size={20} color="#8b5cf6" />
                  <Text style={styles.qrCodeActionButtonText}>保存到相册</Text>
                </>
              )}
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.qrCodeActionButton}
              onPress={() => {
                Alert.alert('分享功能', '分享二维码功能正在开发中');
              }}
            >
              <Ionicons name="share-outline" size={20} color="#8b5cf6" />
              <Text style={styles.qrCodeActionButtonText}>分享给好友</Text>
            </TouchableOpacity>
          </View>
        )}
        
        <Text style={styles.qrCodeDescription}>
          好友扫描此二维码即可加入群聊
        </Text>
      </View>
    </View>
  </Modal>

  // ... existing code ...

  // 在组件顶部添加点赞和评论相关状态
  const [postLiking, setPostLiking] = useState(false);
  const [postCommenting, setPostCommenting] = useState(false);
  
  // 添加签到时间相关状态
  const [lastSignedTime, setLastSignedTime] = useState<string | null>(null);
  const [timeUntilNext, setTimeUntilNext] = useState<string>('');

  // 处理帖子详情页面的点赞功能
  const handlePostLike = async () => {
    if (!currentPost || !isAuthenticated || !token) {
      ToastManager.error({
        title: '请先登录',
        message: '登录后才能点赞',
      });
      return;
    }

    try {
      setPostLiking(true);
      console.log('🎯 开始帖子点赞操作:', {
        momentId: currentPost.id,
        currentLiked: currentPost.isLiked,
        userId: user?.id
      });

      const response = await fetch('https://lifechat.life/api/moment/like', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          moment_id: currentPost.id,
          user_id: Number(user?.id) || 0,
          action: currentPost.isLiked ? 'unlike' : 'like'
        })
      });

      console.log('📡 帖子点赞API响应状态:', response.status);

      if (response.ok) {
        const result = await response.json();
        console.log('✅ 帖子点赞API响应数据:', result);

        // 更新当前帖子状态
        setCurrentPost(prev => {
          if (!prev) return prev;
          
          const newLiked = !prev.isLiked;
          const newLikesCount = prev.isLiked ? (prev.likes || 0) - 1 : (prev.likes || 0) + 1;
          
          console.log('🔄 更新帖子状态:', {
            newLiked,
            newLikesCount
          });

          return {
            ...prev,
            isLiked: newLiked,
            likes: newLikesCount
          };
        });

        ToastManager.success({
          title: currentPost.isLiked ? '取消点赞' : '点赞成功',
          message: currentPost.isLiked ? '已取消点赞' : '点赞成功！',
        });
      } else {
        const errorData = await response.json();
        console.error('❌ 帖子点赞API错误:', errorData);
        throw new Error(errorData.error || '操作失败');
      }
    } catch (error) {
      console.error('❌ 帖子点赞操作失败:', error);
      ToastManager.error({
        title: '操作失败',
        message: error instanceof Error ? error.message : '网络错误，请重试',
      });
    } finally {
      setPostLiking(false);
    }
  };

  // 处理帖子详情页面的评论功能
  const handlePostComment = async () => {
    if (!currentPost || !isAuthenticated || !token) {
      ToastManager.error({
        title: '请先登录',
        message: '登录后才能评论',
      });
      return;
    }

    if (!commentText.trim()) {
      ToastManager.error({
        title: '评论不能为空',
        message: '请输入评论内容',
      });
      return;
    }

    try {
      setPostCommenting(true);
      console.log('🎯 开始帖子评论操作:', {
        momentId: currentPost.id,
        userId: user?.id,
        content: commentText.trim()
      });

      const response = await fetch('https://lifechat.life/api/moment/comment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          moment_id: currentPost.id,
          user_id: user?.id,
          content: commentText.trim(),
          time: new Date().toLocaleString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          }).replace(/\//g, '-')
        })
      });

      console.log('📡 帖子评论API响应状态:', response.status);

      if (response.ok) {
        const result = await response.json();
        console.log('✅ 帖子评论API响应数据:', result);

        // 更新当前帖子状态
        setCurrentPost(prev => {
          if (!prev) return prev;
          
          const newComment = {
            id: `temp_${Date.now()}`,
            content: commentText.trim(),
            time: new Date().toLocaleString('zh-CN', {
              year: 'numeric',
              month: '2-digit',
              day: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
              hour12: true
            }),
            user: {
              id: Number(user?.id) || 0,
              name: user?.nickname || user?.username || '未知用户'
            }
          };

          console.log('🔄 更新帖子评论状态:', {
            newComment
          });

          return {
            ...prev,
            comments: (prev.comments || 0) + 1,
            commentList: [
              ...(prev.commentList || []),
              newComment
            ]
          };
        });
        
        setCommentText('');
        
        ToastManager.success({
          title: '评论成功',
          message: '评论已发布',
        });
      } else {
        const errorData = await response.json();
        console.error('❌ 帖子评论API错误:', errorData);
        throw new Error(errorData.error || '评论失败');
      }
    } catch (error) {
      console.error('❌ 帖子评论失败:', error);
      ToastManager.error({
        title: '评论失败',
        message: error instanceof Error ? error.message : '网络错误，请重试',
      });
    } finally {
      setPostCommenting(false);
    }
  };

  // ... existing code ...

  // 修改帖子详情模态框中的点赞和评论按钮
  <Modal
    visible={showPostDetail}
    animationType="slide"
    presentationStyle="pageSheet"
  >
    <View style={styles.modalContainer}>
      <View style={styles.modalHeader}>
        <TouchableOpacity onPress={() => setShowPostDetail(false)}>
          <Ionicons name="close" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.modalTitle}>帖子详情</Text>
        <View style={{ width: 24 }} />
      </View>
      
      <ScrollView style={styles.postDetail}>
        {currentPost && (
          <>
            {/* 帖子头部信息 */}
            <View style={styles.postHeader}>
              <View style={styles.avatar}>
                {currentPost.avatar && 
                 currentPost.avatar !== '' && 
                 currentPost.avatar !== null && 
                 currentPost.avatar !== undefined ? (
                  // 检查是否是 SVG 格式
                  currentPost.avatar.includes('svg') ? (
                    <SvgUri 
                      uri={currentPost.avatar}
                      width={40}
                      height={40}
                      style={styles.avatarImage}
                      onError={(error) => {
                        console.error('SVG头像加载失败:', error);
                      }}
                    />
                  ) : (
                    // 普通图片格式
                    <Image 
                      source={{ uri: currentPost.avatar }} 
                      style={styles.avatarImage}
                      onError={(error) => {
                        console.error('头像加载失败:', error);
                      }}
                    />
                  )
                ) : (
                  // 没有头像时显示默认图标或文字
                  currentPost.author ? (
                    <Text style={styles.avatarText}>{currentPost.author.charAt(0)}</Text>
                  ) : (
                    <Ionicons name="person" size={24} color="#8b5cf6" />
                  )
                )}
              </View>
              <Text style={styles.postAuthor}>{currentPost.author}</Text>
              <Text style={styles.postTime}>{currentPost.time}</Text>
            </View>
            
            {/* 帖子内容 */}
            <Text style={styles.postContent}>{currentPost.content}</Text>
            
            {/* 帖子图片 */}
            {currentPost.images && currentPost.images.length > 0 && (
              <View style={styles.postImages}>
                {currentPost.images.map((imageUrl, index) => (
                  <View key={index} style={styles.imageContainer}>
                    <Image 
                      source={{ uri: imageUrl }} 
                      style={styles.postImage}
                      resizeMode="cover"
                      onError={(error) => {
                        console.error(`图片${index}加载失败:`, error);
                      }}
                    />
                  </View>
                ))}
              </View>
            )}
            
            {/* 帖子统计信息 - 修改为真实功能 */}
            <View style={styles.postActions}>
                  <TouchableOpacity 
                    style={[
                      styles.actionButton,
                      postLiking && styles.actionButtonDisabled
                    ]}
                    onPress={handlePostLike}
                    disabled={postLiking}
                  >
                    <Ionicons 
                      name={currentPost.isLiked ? "heart" : "heart-outline"} 
                      size={20} 
                      color={currentPost.isLiked ? "#ff4757" : "#666"} 
                    />
                    <Text style={[
                      styles.actionText,
                      currentPost.isLiked && styles.likedText
                    ]}>
                      {currentPost.likes || 0}
                    </Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={styles.actionButton}
                    onPress={() => {
                      // 可以添加评论输入框的显示逻辑
                      console.log('显示评论输入框');
                    }}
                  >
                    <Ionicons name="chatbubble-outline" size={20} color="#666" />
                    <Text style={styles.actionText}>{currentPost.comments || 0}</Text>
                  </TouchableOpacity>
                </View>
                
                {/* 评论列表 */}
                <View style={styles.commentsSection}>
                  <Text style={styles.commentsTitle}>评论 ({currentPost.comments || 0})</Text>
                  
                  {/* 如果有评论数据，显示评论 */}
                  {currentPost.commentList && currentPost.commentList.length > 0 ? (
                    currentPost.commentList.map((comment: any, index: number) => (
                      <View key={comment.id || index} style={styles.commentItem}>
                        <Text style={styles.commentAuthor}>{comment.user?.name || '未知用户'}:</Text>
                        <Text style={styles.commentText}>{comment.content}</Text>
                        <Text style={styles.commentTime}>{comment.time}</Text>
                      </View>
                    ))
                  ) : (
                    <Text style={styles.noCommentsText}>暂无评论</Text>
                  )}
                </View>
                
                {/* 评论输入框 - 修改为真实功能 */}
                <View style={styles.commentInput}>
                  <TextInput
                    style={styles.commentTextInput}
                    placeholder="写评论..."
                    value={commentText}
                    onChangeText={setCommentText}
                    multiline
                    maxLength={500}
                  />
                  <TouchableOpacity 
                    style={[
                      styles.commentSendButton,
                      postCommenting && styles.commentSendButtonDisabled
                    ]}
                    onPress={handlePostComment}
                    disabled={postCommenting || !commentText.trim()}
                  >
                    {postCommenting ? (
                      <LoadingSpinner size="small" />
                    ) : (
                      <Ionicons name="send" size={20} color="#8b5cf6" />
                    )}
                  </TouchableOpacity>
                </View>
              </>
            )}
          </ScrollView>
        </View>
      </Modal>

  // ... existing code ...

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* 内容区域 */}
      <View style={styles.contentContainer}>
        {renderContent()}
      </View>

      {/* 底部标签栏 */}
      <View style={[styles.bottomTabBar, { paddingBottom: insets.bottom }]}>
        <TouchableOpacity 
          style={[styles.tabItem, activeTab === 'chat' && styles.activeTab]}
          onPress={() => setActiveTab('chat')}
        >
          <Ionicons 
            name="chatbubbles-outline" 
            size={24} 
            color={activeTab === 'chat' ? '#8b5cf6' : '#666'} 
          />
          <Text style={[styles.tabText, activeTab === 'chat' && styles.activeTabText]}>
            聊天
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.tabItem, activeTab === 'contacts' && styles.activeTab]}
          onPress={() => setActiveTab('contacts')}
        >
          <Ionicons 
            name="people-outline" 
            size={24} 
            color={activeTab === 'contacts' ? '#8b5cf6' : '#666'} 
          />
          <Text style={[styles.tabText, activeTab === 'contacts' && styles.activeTabText]}>
            通讯录
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.tabItem, activeTab === 'community' && styles.activeTab]}
          onPress={() => setActiveTab('community')}
        >
          <Ionicons 
            name="compass-outline" 
            size={24} 
            color={activeTab === 'community' ? '#8b5cf6' : '#666'} 
          />
          <Text style={[styles.tabText, activeTab === 'community' && styles.activeTabText]}>
            社区
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.tabItem, activeTab === 'me' && styles.activeTab]}
          onPress={() => setActiveTab('me')}
        >
          <Ionicons 
            name="person-outline" 
            size={24} 
            color={isDark ? '#666' : '#666'} 
          />
          <Text style={[styles.tabText, activeTab === 'me' && styles.activeTabText]}>
            我
          </Text>
        </TouchableOpacity>
      </View>

      {/* 编辑资料模态框 */}
      <Modal
        visible={showEditProfile}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowEditProfile(false)}>
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>编辑资料</Text>
            <TouchableOpacity 
              onPress={handleSaveProfile}
              disabled={isEditing}
              style={[styles.saveButtonContainer, isEditing && styles.saveButtonDisabled]}
            >
              <Text style={[styles.saveButtonText, isEditing && styles.saveButtonTextDisabled]}>
                {isEditing ? '保存中...' : '保存'}
              </Text>
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.editProfileForm}>
            <View style={styles.avatarSection}>
              <TouchableOpacity 
                style={styles.profileAvatar}
                onPress={handleAvatarUpload}
                disabled={uploadingAvatar}
              >
                {renderAvatarPreview()}
                {uploadingAvatar && (
                  <View style={styles.uploadingOverlay}>
                    <LoadingSpinner size="small" />
                  </View>
                )}
              </TouchableOpacity>
              <Text style={styles.changeAvatarText}>
                {uploadingAvatar ? '上传中...' : '点击更换头像'}
              </Text>
            </View>
            
            <View style={styles.formSection}>
              <Text style={styles.formLabel}>昵称 *</Text>
              <TextInput 
                style={styles.formInput} 
                placeholder="请输入昵称" 
                value={editFormData.nickname}
                onChangeText={(value) => handleInputChange('nickname', value)}
                maxLength={20}
              />
            </View>
            
            <View style={styles.formSection}>
              <Text style={styles.formLabel}>用户名</Text>
              <TextInput 
                style={styles.formInput} 
                placeholder="请输入用户名" 
                value={editFormData.username}
                onChangeText={(value) => handleInputChange('username', value)}
                maxLength={20}
              />
            </View>
            
            <View style={styles.formSection}>
              <Text style={styles.formLabel}>手机号</Text>
              <TextInput 
                style={styles.formInput} 
                placeholder="请输入手机号" 
                keyboardType="phone-pad"
                value={editFormData.phone}
                onChangeText={(value) => handleInputChange('phone', value)}
                maxLength={11}
              />
            </View>
            
            <View style={styles.formSection}>
              <Text style={styles.formLabel}>钱包地址</Text>
              <View style={styles.addressDisplay}>
                <Text style={styles.addressText}>
                  {user?.address ? formatAddress(user.address) : '未连接'}
                </Text>
              </View>
              <Text style={styles.addressNote}>
                钱包地址不可修改，如需更换请重新连接钱包
              </Text>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* 聊天详情页模态框 */}
      {renderChatDetail()}
                
      {/* 群聊列表模态框 */}
      <Modal
        visible={showGroupList}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowGroupList(false)}>
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>群聊</Text>
            <View style={{ width: 24 }} />
          </View>
          
          <ScrollView style={styles.groupList}>
            <View style={styles.groupSection}>
              <Text style={styles.sectionTitle}>J</Text>
              <TouchableOpacity 
                style={styles.groupItem}
                onPress={() => {
                  setCurrentChat({ 
                    id: 'group_tech', 
                    name: '技术交流群8888', 
                    type: 'group',
                    unread_count: 0,
                    participants: []
                  });
                  setShowGroupList(false);
                  setShowChatDetail(true);
                }}
              >
                <View style={styles.avatar}>
                  <Ionicons name="people" size={24} color="#8b5cf6" />
                </View>
                <Text style={styles.groupName}>技术交流群</Text>
                <Text style={styles.groupMemberCount}>15人</Text>
              </TouchableOpacity>
            </View>
            
            <View style={styles.groupSection}>
              <Text style={styles.sectionTitle}>Y</Text>
              <TouchableOpacity
                style={styles.groupItem}
                onPress={() => {
                  setCurrentChat({ 
                    id: 'group_game', 
                    name: '游戏群', 
                    type: 'group',
                    unread_count: 0,
                    participants: []
                  });
                  setShowGroupList(false);
                  setShowChatDetail(true);
                }}
              >
                <View style={styles.avatar}>
                  <Ionicons name="people" size={24} color="#8b5cf6" />
                </View>
                <Text style={styles.groupName}>游戏群</Text>
                <Text style={styles.groupMemberCount}>8人</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* 通知模态框 */}
      <Modal
        visible={showNotifications}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowNotifications(false)}>
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>通知</Text>
            <View style={{ width: 24 }} />
          </View>
          
          <ScrollView style={styles.notificationList}>
            <View style={styles.notificationSection}>
              <Text style={styles.sectionTitle}>好友申请</Text>
              <View style={styles.notificationItem}>
                <View style={styles.avatar}>
                  {isAuthenticated && user?.avatar && 
                  user.avatar !== '' && 
                  user.avatar !== null && 
                  user.avatar !== undefined ? (
                    <Image 
                      source={{ uri: user.avatar }} 
                      style={styles.profileAvatarImage}
                      onError={(error) => {
                        console.error('头像加载失败:', error);
                      }}
                    />
                  ) : (
                    <Ionicons name="person" size={24} color="#8b5cf6" />
                  )}
                </View>
                <View style={styles.notificationInfo}>
                  <Text style={styles.notificationText}>王七请求添加您为好友</Text>
                  <Text style={styles.notificationTime}>2小时前</Text>
                </View>
                <View style={styles.notificationActions}>
                  <TouchableOpacity style={styles.acceptButton}>
                    <Text style={styles.acceptButtonText}>同意</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.rejectButton}>
                    <Text style={styles.rejectButtonText}>拒绝</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
            
            <View style={styles.notificationSection}>
              <Text style={styles.sectionTitle}>群组通知</Text>
              <View style={styles.notificationItem}>
                <View style={styles.avatar}>
                  <Ionicons name="people" size={24} color="#8b5cf6" />
                </View>
                <View style={styles.notificationInfo}>
                  <Text style={styles.notificationText}>您被邀请加入"学习交流群"</Text>
                  <Text style={styles.notificationTime}>1天前</Text>
                </View>
                <View style={styles.notificationActions}>
                  <TouchableOpacity style={styles.acceptButton}>
                    <Text style={styles.acceptButtonText}>同意</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.rejectButton}>
                    <Text style={styles.rejectButtonText}>拒绝</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* 帖子详情模态框 */}
      <Modal
        visible={showPostDetail}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowPostDetail(false)}>
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>帖子详情</Text>
            <View style={{ width: 24 }} />
          </View>
          
          <ScrollView style={styles.postDetail}>
            {currentPost && (
              <>
                {/* 帖子头部信息 */}
                <View style={styles.postHeader}>
                  <View style={styles.avatar}>
                    {currentPost.avatar && 
                     currentPost.avatar !== '' && 
                     currentPost.avatar !== null && 
                     currentPost.avatar !== undefined ? (
                      // 检查是否是 SVG 格式
                      currentPost.avatar.includes('svg') ? (
                        <SvgUri 
                          uri={currentPost.avatar}
                          width={40}
                          height={40}
                          style={styles.avatarImage}
                          onError={(error) => {
                            console.error('SVG头像加载失败:', error);
                          }}
                        />
                      ) : (
                        // 普通图片格式
                        <Image 
                          source={{ uri: currentPost.avatar }} 
                          style={styles.avatarImage}
                          onError={(error) => {
                            console.error('头像加载失败:', error);
                          }}
                        />
                      )
                    ) : (
                      // 没有头像时显示默认图标或文字
                      currentPost.author ? (
                        <Text style={styles.avatarText}>{currentPost.author.charAt(0)}</Text>
                      ) : (
                        <Ionicons name="person" size={24} color="#8b5cf6" />
                      )
                    )}
                  </View>
                  <Text style={styles.postAuthor}>{currentPost.author}</Text>
                  <Text style={styles.postTime}>{currentPost.time}</Text>
                </View>
                
                {/* 帖子内容 */}
                <Text style={styles.postContent}>{currentPost.content}</Text>
                
                {/* 帖子图片 */}
                {currentPost.images && currentPost.images.length > 0 && (
                  <View style={styles.postImages}>
                    {currentPost.images.map((imageUrl, index) => (
                      <View key={index} style={styles.imageContainer}>
                        <Image 
                          source={{ uri: imageUrl }} 
                          style={styles.postImage}
                          resizeMode="cover"
                          onError={(error) => {
                            console.error(`图片${index}加载失败:`, error);
                          }}
                        />
                      </View>
                    ))}
                  </View>
                )}
                
                {/* 帖子统计信息 - 修改为真实功能 */}
                <View style={styles.postActions}>
                  <TouchableOpacity 
                    style={[
                      styles.actionButton,
                      postLiking && styles.actionButtonDisabled
                    ]}
                    onPress={handlePostLike}
                    disabled={postLiking}
                  >
                    <Ionicons 
                      name={currentPost.isLiked ? "heart" : "heart-outline"} 
                      size={20} 
                      color={currentPost.isLiked ? "#ff4757" : "#666"} 
                    />
                    <Text style={[
                      styles.actionText,
                      currentPost.isLiked && styles.likedText
                    ]}>
                      {currentPost.likes || 0}
                    </Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={styles.actionButton}
                    onPress={() => {
                      // 可以添加评论输入框的显示逻辑
                      console.log('显示评论输入框');
                    }}
                  >
                    <Ionicons name="chatbubble-outline" size={20} color="#666" />
                    <Text style={styles.actionText}>{currentPost.comments || 0}</Text>
                  </TouchableOpacity>
                </View>
                
                {/* 评论列表 */}
                <View style={styles.commentsSection}>
                  <Text style={styles.commentsTitle}>评论 ({currentPost.comments || 0})</Text>
                  
                  {/* 如果有评论数据，显示评论 */}
                  {currentPost.commentList && currentPost.commentList.length > 0 ? (
                    currentPost.commentList.map((comment: any, index: number) => (
                      <View key={comment.id || index} style={styles.commentItem}>
                        <Text style={styles.commentAuthor}>{comment.user?.name || '未知用户'}:</Text>
                        <Text style={styles.commentText}>{comment.content}</Text>
                        <Text style={styles.commentTime}>{comment.time}</Text>
                      </View>
                    ))
                  ) : (
                    <Text style={styles.noCommentsText}>暂无评论</Text>
                  )}
                </View>
                
                {/* 评论输入框 - 修改为真实功能 */}
                <View style={styles.commentInput}>
                  <TextInput
                    style={styles.commentTextInput}
                    placeholder="写评论..."
                    value={commentText}
                    onChangeText={setCommentText}
                    multiline
                    maxLength={500}
                  />
                  <TouchableOpacity 
                    style={[
                      styles.commentSendButton,
                      postCommenting && styles.commentSendButtonDisabled
                    ]}
                    onPress={handlePostComment}
                    disabled={postCommenting || !commentText.trim()}
                  >
                    {postCommenting ? (
                      <LoadingSpinner size="small" />
                    ) : (
                      <Ionicons name="send" size={20} color="#8b5cf6" />
                    )}
                  </TouchableOpacity>
                </View>
              </>
            )}
          </ScrollView>
        </View>
      </Modal>

      {/* 用户资料模态框 */}
      <Modal
        visible={showUserProfile}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowUserProfile(false)}>
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>用户资料</Text>
            <View style={{ width: 24 }} />
          </View>
          
          <ScrollView 
            style={styles.userProfile}
            contentContainerStyle={{ alignItems: 'center' }}
          >
            <View style={styles.profileAvatar}>
              {isAuthenticated && user?.avatar && 
               user.avatar !== '' && 
               user.avatar !== null && 
               user.avatar !== undefined ? (
                <Image 
                  source={{ uri: user.avatar }} 
                  style={styles.profileAvatarImage}
                  onError={(error) => {
                    console.error('头像加载失败:', error);
                  }}
                />
              ) : (
                <Ionicons name="person" size={80} color="#8b5cf6" />
              )}
            </View>
            <Text style={styles.profileName}>{user?.nickname || user?.name || '未登录'}</Text>
            <Text style={styles.profileStatus}>在线</Text>
            
            <View style={styles.profileActions}>
              <TouchableOpacity style={styles.profileActionButton}>
                <Ionicons name="call" size={20} color="#666" />
                <Text style={styles.profileActionText}>电话</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.profileActionButton}>
                <Ionicons name="videocam" size={20} color="#666" />
                <Text style={styles.profileActionText}>视频</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.profileActionButton}>
                <Ionicons name="chatbubble" size={20} color="#666" />
                <Text style={styles.profileActionText}>发消息</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* 钱包签名弹窗 */}
      <Modal
        visible={showSignModal}
        transparent
        animationType={Platform.OS === 'ios' ? 'none' : 'fade'}
        onRequestClose={() => {
          router.navigate('/');
        }}
      >
        <Animated.View style={[styles.modalOverlay, { opacity: modalOpacity }]}>
          <Animated.View style={[
            styles.modalContent,
            { 
              backgroundColor: isDark ? '#2D3748' : '#fff',
              transform: [{ scale: modalScale }]
            }
          ]}>
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => {
                hideModalAnimation(() => {
                  setShowSignModal(false);
                  router.navigate('/');
                });
              }}
              activeOpacity={0.7}
            >
              <Ionicons name="close" size={24} color={isDark ? '#CBD5E0' : '#718096'} />
            </TouchableOpacity>
            <ThemedText style={[styles.modalTitle, { color: isDark ? '#fff' : '#333' }]}>
              Life Chat 登录验证
            </ThemedText>
            
            {walletMode === 'internal' && currentAddress ? (
              <>
                <View style={styles.signInfoContainer}>
                  <View style={styles.infoRow}>
                    <ThemedText style={[styles.infoLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                      当前地址
                    </ThemedText>
                    <ThemedText style={[styles.infoValue, { color: isDark ? '#fff' : '#333' }]}>
                      {formatAddress(currentAddress)}
                    </ThemedText>
                  </View>
                  
                  <View style={styles.infoRow}>
                    <ThemedText style={[styles.infoLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                      签名内容
                    </ThemedText>
                    <View style={styles.messageContainer}>
                      <ThemedText style={[styles.messageText, { color: isDark ? '#fff' : '#333' }]}>
                        {generateSignMessage()}
                      </ThemedText>
                    </View>
                  </View>
                  
                  {/* 新增：显示上次签名时间 */}
                  <View style={styles.infoRow}>
                    <ThemedText style={[styles.infoLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                      上次签到
                    </ThemedText>
                    <ThemedText style={[styles.infoValue, { color: isDark ? '#fff' : '#333' }]}>
                      {lastSignedTime || '首次签到'}
                    </ThemedText>
                  </View>
                  
                  {/* 新增：显示距离下次签到的时间 */}
                  <View style={styles.infoRow}>
                    <ThemedText style={[styles.infoLabel, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                      下次签到
                    </ThemedText>
                    <ThemedText style={[styles.infoValue, { color: isDark ? '#fff' : '#333' }]}>
                      {timeUntilNext || '计算中...'}
                    </ThemedText>
                  </View>
                  
                  <ThemedText style={[styles.signDescription, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    Life Chat 需要验证您的身份。此签名不会产生任何费用。
                    {'\n'}💡 每天只需签到一次，签到后24小时内无需重复签名。
                  </ThemedText>
                </View>
                
                <View style={styles.modalButtons}>
                  <CustomButton
                    title="关闭"
                    onPress={() => {
                      hideModalAnimation(() => {
                        setShowSignModal(false);
                        router.navigate('/');
                      });
                    }}
                    variant="secondary"
                    style={StyleSheet.flatten([styles.modalButton, styles.modalButtonEqual])}
                  />
                  <CustomButton
                    title={signing ? "签到中..." : "每日签到"}
                    onPress={handleSign}
                    variant="primary"
                    disabled={signing}
                    style={StyleSheet.flatten([styles.modalButton, styles.modalButtonEqual, { backgroundColor: '#8b5cf6' }])}
                  />
                </View>
              </>
            ) : (
              <>
                <View style={styles.notConnectedContainer}>
                  <Ionicons name="wallet-outline" size={60} color="#8b5cf6" />
                  <ThemedText style={[styles.notConnectedText, { color: isDark ? '#fff' : '#333' }]}>
                    需要连接内部钱包
                  </ThemedText>
                  <ThemedText style={[styles.notConnectedDescription, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    Life Chat 需要使用内部钱包进行身份验证
                  </ThemedText>
                  {walletMode === 'hardware' && (
                    <ThemedText style={[styles.hardwareNote, { color: '#F6AD55' }]}>
                      *硬件钱包暂不支持此功能
                    </ThemedText>
                  )}
                  <ThemedText style={[styles.notConnectedHint, { color: isDark ? '#A0AEC0' : '#718096' }]}>
                    请前往首页连接内部钱包
                  </ThemedText>
                </View>
              </>
            )}
          </Animated.View>
        </Animated.View>
      </Modal>

      {/* 群聊设置模态框 */}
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
            <View style={{ width: 24 }} />
          </View>
          
          <ScrollView style={styles.groupSettingsContent}>
            {/* 群聊头像设置 */}
            <View style={styles.groupSettingsAvatarSection}>
              <Text style={styles.sectionTitle}>群聊头像</Text>
              <TouchableOpacity 
                style={styles.groupSettingsAvatarContainer}
                onPress={() => setShowGroupAvatarEdit(true)}
              >
                {currentChat?.avatar ? (
                  <Image 
                    source={{ uri: currentChat.avatar }} 
                    style={styles.groupSettingsAvatarImage}
                  />
                ) : (
                  <Ionicons name="people" size={48} color="#8b5cf6" />
                )}
              </TouchableOpacity>
              <Text style={styles.groupSettingsChangeAvatarText}>
                点击更换群头像
              </Text>
            </View>
            
            {/* 群聊二维码功能 */}
            <View style={styles.groupSettingsQRCodeSection}>
              <Text style={styles.sectionTitle}>群聊二维码</Text>
              <View style={styles.groupSettingsQRCodeActions}>
                <TouchableOpacity 
                  style={styles.groupSettingsQRCodeButton}
                  onPress={shareGroupQRCode}
                >
                  <Ionicons name="qr-code-outline" size={24} color="#8b5cf6" />
                  <Text style={styles.groupSettingsQRCodeButtonText}>生成入群码</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.groupSettingsQRCodeButton}
                  onPress={showQRCodeScannerOptions}
                >
                  <Ionicons name="scan-outline" size={24} color="#8b5cf6" />
                  <Text style={styles.groupSettingsQRCodeButtonText}>扫描入群</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.groupSettingsQRCodeHint}>
                生成二维码分享给好友，或扫描/选择二维码图片加入群聊
              </Text>
            </View>
            
            {/* 其他群聊设置项可以在这里添加 */}
            <View style={styles.groupSettingsInfoSection}>
              <Text style={styles.sectionTitle}>群聊信息</Text>
              <View style={styles.groupSettingsInfoRow}>
                <Text style={styles.groupSettingsInfoLabel}>群聊名称</Text>
                <Text style={styles.groupSettingsInfoValue}>{currentChat?.name || '群聊'}</Text>
              </View>
              {/* <View style={styles.groupSettingsInfoRow}>
                <Text style={styles.groupSettingsInfoLabel}>群聊ID</Text>
                <Text style={styles.groupSettingsInfoValue}>{currentChat?.id || '未知'}</Text>
              </View> */}
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* 群聊头像修改页面 */}
      <Modal
        visible={showGroupAvatarEdit}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowGroupAvatarEdit(false)}>
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>修改群头像</Text>
            <View style={{ width: 24 }} />
          </View>
          
          <View style={styles.groupAvatarEditContent}>
            {/* 当前头像预览 */}
            <View style={styles.groupAvatarEditCurrentSection}>
              <Text style={styles.sectionTitle}>当前头像</Text>
              <View style={styles.groupAvatarEditCurrentContainer}>
                {currentChat?.avatar ? (
                  <Image 
                    source={{ uri: currentChat.avatar }} 
                    style={styles.groupAvatarEditCurrentImage}
                  />
                ) : (
                  <Ionicons name="people" size={80} color="#8b5cf6" />
                )}
              </View>
            </View>
            
            {/* 上传新头像 */}
            <View style={styles.groupAvatarEditUploadSection}>
              <Text style={styles.sectionTitle}>上传新头像</Text>
              <TouchableOpacity 
                style={styles.groupAvatarEditUploadButton}
                onPress={handleGroupAvatarUpload}
                disabled={uploadingGroupAvatar}
              >
                {uploadingGroupAvatar ? (
                  <View style={styles.groupAvatarEditUploadingContent}>
                    <LoadingSpinner size="small" />
                    <Text style={styles.groupAvatarEditUploadingText}>上传中...</Text>
                  </View>
                ) : (
                  <View style={styles.groupAvatarEditUploadContent}>
                    <Ionicons name="cloud-upload-outline" size={32} color="#8b5cf6" />
                    <Text style={styles.groupAvatarEditUploadText}>选择图片</Text>
                  </View>
                )}
              </TouchableOpacity>
              <Text style={styles.groupAvatarEditUploadHint}>
                支持 JPG、PNG 格式，建议尺寸 200x200 像素
              </Text>
            </View>
          </View>
        </View>
      </Modal>

      {/* 群聊二维码显示模态框 */}
      <Modal
        visible={showGroupQRCode}
        transparent
        animationType="fade"
        onRequestClose={() => setShowGroupQRCode(false)}
      >
        <View style={styles.qrCodeModalOverlay}>
          <View style={styles.qrCodeModalContent}>
            <View style={styles.qrCodeModalHeader}>
              <Text style={styles.qrCodeModalTitle}>群聊入群码</Text>
              <TouchableOpacity 
                onPress={() => setShowGroupQRCode(false)}
                style={styles.qrCodeModalCloseButton}
              >
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.qrCodeContainer}>
              {isGeneratingQRCode ? (
                // 加载状态
                <View style={styles.qrCodeLoadingContainer}>
                  <LoadingSpinner size="large" />
                  <Text style={styles.qrCodeLoadingText}>正在生成二维码...</Text>
                  <Text style={styles.qrCodeLoadingSubText}>请稍候，这可能需要几秒钟</Text>
                </View>
              ) : groupQRCodeData ? (
                // 显示实际的二维码图片
                <View style={styles.qrCodeImageContainer}>
                  <Image 
                    source={{ 
                      uri: groupQRCodeData
                    }} 
                    style={styles.qrCodeImage}
                    resizeMode="contain"
                    onLoad={() => console.log('✅ 二维码图片加载成功')}
                    onError={(error) => {
                      console.error('❌ 二维码图片加载失败:', error);
                      console.error('❌ 图片URI长度:', groupQRCodeData.length);
                      console.error('❌ 图片URI前100字符:', groupQRCodeData.substring(0, 100));
                    }}
                  />
                  <Text style={styles.qrCodeSuccessText}>✅ 二维码生成成功</Text>
                  <Text style={styles.qrCodeDataInfo}>
                    数据长度: {groupQRCodeData.length} 字符
                  </Text>
                  <Text style={styles.qrCodeDataInfo}>
                    格式: {groupQRCodeData.startsWith('data:image/') ? '完整URI' : '仅base64'}
                  </Text>
                  {/* 添加调试信息，但限制显示长度 */}
                  <Text style={styles.qrCodeDataInfo}>
                    预览: {groupQRCodeData.substring(0, 50)}...
                  </Text>
                </View>
              ) : (
                // 默认状态
                <View style={styles.qrCodePlaceholder}>
                  <Ionicons name="qr-code" size={120} color="#8b5cf6" />
                  <Text style={styles.qrCodePlaceholderText}>点击生成二维码</Text>
                  <Text style={styles.qrCodePlaceholderSubText}>生成后可分享给好友</Text>
                </View>
              )}
            </View>
            
            {!isGeneratingQRCode && groupQRCodeData && (
              <View style={styles.qrCodeActions}>
                <TouchableOpacity 
                  style={[
                    styles.qrCodeActionButton,
                    isSavingQRCode && styles.qrCodeActionButtonDisabled
                  ]}
                  onPress={saveQRCodeToAlbum}
                  disabled={isSavingQRCode}
                >
                  {isSavingQRCode ? (
                    <View style={styles.qrCodeActionButtonLoading}>
                      <LoadingSpinner size="small" />
                      <Text style={styles.qrCodeActionButtonText}>保存中...</Text>
                    </View>
                  ) : (
                    <>
                      <Ionicons name="download-outline" size={20} color="#8b5cf6" />
                      <Text style={styles.qrCodeActionButtonText}>保存到相册</Text>
                    </>
                  )}
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.qrCodeActionButton}
                  onPress={() => {
                    Alert.alert('分享功能', '分享二维码功能正在开发中');
                  }}
                >
                  <Ionicons name="share-outline" size={20} color="#8b5cf6" />
                  <Text style={styles.qrCodeActionButtonText}>分享给好友</Text>
                </TouchableOpacity>
              </View>
            )}
            
            <Text style={styles.qrCodeDescription}>
              好友扫描此二维码即可加入群聊
            </Text>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  contentContainer: {
    flex: 1,
  },
  // 底部标签栏样式
  bottomTabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 10,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  activeTab: {
    // 当前选中的标签样式
  },
  tabText: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  activeTabText: {
    color: '#8b5cf6',
    fontWeight: '600',
  },
  // 模态框样式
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
  // 聊天详情页样式
  chatMessages: {
    flex: 1,
    padding: 20,
  },
  messageItem: {
    alignSelf: 'flex-start',
    backgroundColor: '#f5f5f5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 8,
    maxWidth: '75%',
  },
  messageText: {
    fontSize: 15,
    color: '#333',
    lineHeight: 20,
  },
  messageTime: {
    fontSize: 11,
    color: '#aaa',
    marginTop: 2,
    alignSelf: 'flex-end',
  },
  chatInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  voiceButton: {
    padding: 10,
  },
  messageInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginHorizontal: 10,
  },
  sendButton: {
    padding: 10,
  },
  chatActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  actionButton: {
    alignItems: 'center',
  },
  actionText: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
  },
  // 群聊列表样式
  groupList: {
    flex: 1,
  },
  groupSection: {
    paddingHorizontal: 20,
  },
  groupItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  groupName: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    marginLeft: 15,
  },
  groupMemberCount: {
    fontSize: 14,
    color: '#666',
  },
  // 通知样式
  notificationList: {
    flex: 1,
  },
  notificationSection: {
    paddingHorizontal: 20,
  },
  notificationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  notificationInfo: {
    flex: 1,
    marginLeft: 15,
  },
  notificationText: {
    fontSize: 16,
    color: '#333',
    marginBottom: 5,
  },
  notificationTime: {
    fontSize: 12,
    color: '#999',
  },
  notificationActions: {
    flexDirection: 'row',
    gap: 10,
  },
  acceptButton: {
    backgroundColor: '#8b5cf6',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
  },
  acceptButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  rejectButton: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
  },
  rejectButtonText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '600',
  },
  // 帖子详情样式
  postDetail: {
    flex: 1,
    padding: 20,
  },
  postActions: {
    flexDirection: 'row',
    gap: 20,
    marginVertical: 15,
  },
  commentsSection: {
    marginTop: 20,
  },
  commentsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  commentItem: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  commentAuthor: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8b5cf6',
    marginRight: 8,
  },
  commentText: {
    fontSize: 14,
    color: '#333',
  },
  commentInput: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  commentTextInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginRight: 10,
  },
  commentSendButton: {
    padding: 10,
  },
  // 用户资料样式
  userProfile: {
    flex: 1,
    alignItems: 'center',
    padding: 20,
  },
  profileActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: 30,
  },
  profileActionButton: {
    alignItems: 'center',
    padding: 15,
  },
  profileActionText: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
  },
  // 钱包签名弹窗样式
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '85%',
    maxWidth: 400,
    borderRadius: 15,
    padding: 20,
  },
  modalCloseButton: {
    position: 'absolute',
    right: 15,
    top: 15,
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  signInfoContainer: {
    marginBottom: 20,
  },
  infoRow: {
    marginBottom: 16,
  },
  infoLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '500',
  },
  messageContainer: {
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    borderRadius: 8,
    padding: 12,
  },
  messageText: {
    fontSize: 12,
    fontFamily: 'monospace',
    lineHeight: 18,
    textAlign: 'center',
  },
  signDescription: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 12,
    textAlign: 'center',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 20,
    paddingHorizontal: 10,
  },
  modalButton: {
    flex: 1,
    borderRadius: 8,
  },
  modalButtonEqual: {
    minWidth: 120,
    flex: 0.45,
  },
  notConnectedContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  notConnectedText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  notConnectedDescription: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
    paddingHorizontal: 20,
    lineHeight: 20,
  },
  hardwareNote: {
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 8,
  },
  notConnectedHint: {
    fontSize: 14,
    marginTop: 20,
    fontStyle: 'italic',
  },
  // 测试按钮样式
  testButton: {
    backgroundColor: '#8b5cf6',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    margin: 20,
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  testButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  // 编辑资料相关样式
  saveButtonContainer: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    fontSize: 16,
    color: '#8b5cf6',
    fontWeight: '600',
  },
  saveButtonTextDisabled: {
    color: '#999',
  },
  editProfileForm: {
    flex: 1,
    padding: 20,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 30,
    position: 'relative',
  },
  profileAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  profileAvatarImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  changeAvatarText: {
    fontSize: 14,
    color: '#666',
    marginTop: 10,
  },
  formSection: {
    marginBottom: 20,
  },
  formLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  formInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  addressDisplay: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 12,
    backgroundColor: '#f8f9fa',
  },
  addressText: {
    fontSize: 16,
    color: '#666',
    fontFamily: 'monospace',
  },
  addressNote: {
    fontSize: 12,
    color: '#999',
    marginTop: 5,
    fontStyle: 'italic',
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
  // 通用样式
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#8b5cf6',
    paddingVertical: 10,
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 20,
    marginHorizontal: -20,
  },
  // 添加缺失的样式
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  postAuthor: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginRight: 10,
  },
  postTime: {
    fontSize: 12,
    color: '#999',
  },
  postContent: {
    fontSize: 16,
    color: '#333',
    lineHeight: 22,
  },
  profileName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  profileStatus: {
    fontSize: 14,
    color: '#8b5cf6',
  },
  // 简化：最基础的聊天页面样式
  pageContent: {
    flex: 1,
    padding: 20,
  },
  pageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  headerButton: {
    padding: 10,
  },
  chatList: {
    //
  },
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  chatInfo: {
    marginLeft: 15,
  },
  chatName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  chatPreviewText: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  chatTime: {
    fontSize: 12,
    color: '#999',
    marginLeft: 10,
  },
  messageItemMe: {
    alignSelf: 'flex-end',
    backgroundColor: '#e8e2ff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 8,
    maxWidth: '75%',
  },
  messageTextMe: {
    color: '#4a4a4a',
  },
  messageTimeMe: {
    color: '#999',
    alignSelf: 'flex-start',
  },
  contactName: {
    fontSize: 16,
    color: '#333',
  },
  contactList: {
    flex: 1,
  },
  functionSection: {
    flexDirection: 'row',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  functionItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 15,
  },
  functionIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  functionText: {
    fontSize: 14,
    color: '#333',
  },
  contactSection: {
    paddingHorizontal: 20,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  // 帖子详情模态框新增样式
  postImages: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10,
    marginBottom: 15,
  },
  imageContainer: {
    width: '33.33%', // 每行3张图片
    aspectRatio: 1,
    marginBottom: 5,
  },
  postImage: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  avatarText: {
    fontSize: 24,
    color: '#fff',
    fontWeight: 'bold',
  },
  noCommentsText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginTop: 10,
  },
  commentTime: {
    fontSize: 12,
    color: '#999',
    marginTop: 5,
  },
  // 帖子详情相关样式
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
  noMessagesText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginTop: 10,
  },
  // 语音消息样式 - 与群聊保持一致
  voiceInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  voiceButtonPlaceholder: {
    width: 50, // 占位符宽度，与喇叭按钮宽度一致
  },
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
  voiceRecordText: {
    fontSize: 16,
    color: '#666',
  },
  voiceRecordTextRecording: {
    color: '#fff',
  },
  voiceMessageWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingVertical: 4,
    minWidth: 140,
    gap: 8,
  },
  voiceMessageWrapperMe: {
    flexDirection: 'row-reverse',
  },
  voiceIconContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  voiceWaveContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    flex: 1,
    justifyContent: 'center',
  },
  voiceWave: {
    backgroundColor: '#d0d0d0',
    borderRadius: 2,
  },
  voiceDuration: {
    fontSize: 12,
    color: '#999',
    minWidth: 30,
    textAlign: 'right',
  },
  voiceDurationMe: {
    textAlign: 'left',
  },
  // 发送按钮禁用状态
  sendButtonDisabled: {
    opacity: 0.5,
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
  // 群聊设置相关样式
  groupSettingsContent: {
    flex: 1,
    padding: 20,
  },
  groupSettingsAvatarSection: {
    alignItems: 'center',
    marginBottom: 30,
  },
  groupSettingsAvatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  groupSettingsAvatarImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  groupSettingsInfoSection: {
    marginBottom: 20,
  },
  groupSettingsInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  groupSettingsInfoLabel: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  groupSettingsInfoValue: {
    fontSize: 16,
    color: '#666',
    fontFamily: 'monospace',
  },
  groupSettingsChangeAvatarText: {
    fontSize: 14,
    color: '#666',
  },

  groupAvatarEditContent: {
    flex: 1,
    padding: 20,
  },
  groupAvatarEditCurrentSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  groupAvatarEditCurrentContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  groupAvatarEditCurrentImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  groupAvatarEditUploadSection: {
    alignItems: 'center',
  },
  groupAvatarEditUploadButton: {
    width: 200,
    height: 120,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#8b5cf6',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    backgroundColor: 'rgba(139, 92, 246, 0.05)',
  },
  groupAvatarEditUploadContent: {
    alignItems: 'center',
  },
  groupAvatarEditUploadText: {
    fontSize: 16,
    color: '#8b5cf6',
    marginTop: 8,
    fontWeight: '500',
  },
  groupAvatarEditUploadingContent: {
    alignItems: 'center',
  },
  groupAvatarEditUploadingText: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
  },
  groupAvatarEditUploadHint: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    lineHeight: 18,
  },
  groupSettingsQRCodeSection: {
    marginBottom: 30,
  },
  groupSettingsQRCodeActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 15,
  },
  groupSettingsQRCodeButton: {
    alignItems: 'center',
    padding: 15,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    borderRadius: 12,
    minWidth: 100,
  },
  groupSettingsQRCodeButtonText: {
    fontSize: 14,
    color: '#8b5cf6',
    marginTop: 8,
    fontWeight: '500',
  },
  groupSettingsQRCodeHint: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 20,
  },
  qrCodeModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  qrCodeModalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    width: '85%',
    maxWidth: 350,
    alignItems: 'center',
  },
  qrCodeModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 20,
  },
  qrCodeModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  qrCodeModalCloseButton: {
    padding: 5,
  },
  qrCodeContainer: {
    marginBottom: 20,
    alignItems: 'center',
  },
  qrCodePlaceholder: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e9ecef',
    borderStyle: 'dashed',
  },
  qrCodePlaceholderText: {
    fontSize: 14,
    color: '#666',
    marginTop: 10,
    marginBottom: 5,
  },
  qrCodeDataText: {
    fontSize: 10,
    color: '#999',
    fontFamily: 'monospace',
    textAlign: 'center',
    maxWidth: 200,
  },
  qrCodeActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 20,
  },
  qrCodeActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    borderRadius: 8,
    minWidth: 100,
    justifyContent: 'center',
  },
  qrCodeActionButtonText: {
    fontSize: 14,
    color: '#8b5cf6',
    marginLeft: 6,
    fontWeight: '500',
  },
  qrCodeDescription: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    lineHeight: 18,
  },
  // 二维码相关新增样式
  qrCodeLoadingContainer: {
    alignItems: 'center',
    padding: 30,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e9ecef',
    borderStyle: 'dashed',
    minHeight: 200,
    justifyContent: 'center',
  },
  qrCodeLoadingText: {
    fontSize: 16,
    color: '#666',
    marginTop: 15,
    textAlign: 'center',
    fontWeight: '500',
  },
  qrCodeLoadingSubText: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
  },
  qrCodeImageContainer: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e9ecef',
    borderStyle: 'dashed',
  },
  qrCodeImage: {
    width: 200,
    height: 200,
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  qrCodeSuccessText: {
    fontSize: 16,
    color: '#28a745',
    marginTop: 15,
    fontWeight: '600',
  },
  qrCodeDataInfo: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
    fontFamily: 'monospace',
  },
  qrCodePlaceholderSubText: {
    fontSize: 12,
    color: '#999',
    marginTop: 5,
    textAlign: 'center',
  },
  qrCodeActionButtonDisabled: {
    opacity: 0.6,
  },
  qrCodeActionButtonLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 新增：点赞和评论相关样式
  actionButtonDisabled: {
    opacity: 0.5,
  },
  likedText: {
    color: '#ff4757',
    fontWeight: '600',
  },
  commentSendButtonDisabled: {
    opacity: 0.5,
  },
  // 新增：头像图片样式
  avatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
});