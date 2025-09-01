// 聊天列表页面
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Image, Alert, RefreshControl, Modal, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '@/app/(socialtabs)/store';
import { SvgUri } from 'react-native-svg';
import { ToastManager } from '@/utils/toast';
import * as ImagePicker from 'expo-image-picker';

interface ChatListItem {
  id: string;
  name: string;
  avatar: string;
  is_group: boolean;
  lastMessage: string | null;
  time: string | null;
  unreadCount: number;
  lastSenderName?: string;
}

interface ChatsPageProps {
  onChatPress: (chat: ChatListItem) => void;
}

export const ChatsPage: React.FC<ChatsPageProps> = ({ onChatPress }) => {
  const [chatList, setChatList] = useState<ChatListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const { user, token, isAuthenticated } = useAppStore();

  // 在组件顶部添加状态
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showAddFriendModal, setShowAddFriendModal] = useState(false);
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);

  // 在组件顶部添加状态
  const [groupFormData, setGroupFormData] = useState({
    name: '',
    description: '',
    avatar: ''
  });
  const [selectedFriends, setSelectedFriends] = useState<number[]>([]);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [friendsList, setFriendsList] = useState<any[]>([]);

  const [searchKeyword, setSearchKeyword] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [sendingRequest, setSendingRequest] = useState<number | null>(null);

  // 添加扫码进群相关状态
  const [showQRCodeScanner, setShowQRCodeScanner] = useState(false);

  // 在页面头部添加加号按钮
  const handleShowAddMenu = useCallback(() => {
    try {
      setShowAddMenu(true);
    } catch (error) {
      console.error('设置菜单状态失败:', error);
    }
  }, []);

  // 修复 renderHeader 函数
  const renderHeader = () => (
    <View style={styles.pageHeader}>
      <Text style={styles.pageTitle}>聊天</Text>
      <TouchableOpacity 
        style={styles.addButton}
        onPress={handleShowAddMenu}
      >
        <Ionicons name="add" size={24} color="#8b5cf6" />
      </TouchableOpacity>
    </View>
  );

  // 修改搜索用户函数，添加调试信息
  const handleSearchUser = async () => {
    if (!searchKeyword.trim()) {
      ToastManager.error({
        title: '请输入搜索关键词',
        message: '请输入用户名、手机号或钱包地址'
      });
      return;
    }
    
    console.log('🔍 开始搜索用户，关键词:', searchKeyword.trim());
    
    try {
      setSearching(true);
      const { searchUser } = useAppStore.getState();
      const results = await searchUser(searchKeyword.trim());
      
      console.log('✅ 搜索结果:', results);
      setSearchResults(results);
      
      if (results.length === 0) {
        ToastManager.info({
          title: '未找到用户',
          message: '请尝试其他关键词'
        });
      } else {
        ToastManager.success({
          title: '搜索完成',
          message: `找到 ${results.length} 个可添加的用户`
        });
      }
    } catch (error) {
      console.error('❌ 搜索用户失败:', error);
      ToastManager.error({
        title: '搜索失败',
        message: error instanceof Error ? error.message : '网络错误，请重试'
      });
    } finally {
      setSearching(false);
    }
  };

  // 修改发送好友申请函数
  const handleSendFriendRequest = async (userId: number) => {
    try {
      setSendingRequest(userId);
      console.log('📤 开始发送好友申请给用户:', userId);
      
      const { sendFriendRequest } = useAppStore.getState();
      await sendFriendRequest(userId);
      
      console.log('✅ 好友申请发送成功');
      
      ToastManager.success({
        title: '申请已发送',
        message: '好友申请已发送，等待对方同意'
      });
      
      // 从搜索结果中移除已发送申请的用户
      setSearchResults(prev => prev.filter(user => user.id !== userId));
      
      // 或者更新用户状态为"已发送"
      setSearchResults(prev => prev.map(user => 
        user.id === userId 
          ? { ...user, is_applied: 1 }
          : user
      ));
      
    } catch (error) {
      console.error('❌ 发送好友申请失败:', error);
      ToastManager.error({
        title: '发送失败',
        message: error instanceof Error ? error.message : '未知错误'
      });
    } finally {
      setSendingRequest(null);
    }
  };

  // 更新检查好友状态的函数
  const isAlreadyFriend = (userId: number) => {
    return friendsList.some(friend => friend.id === userId);
  };

  // 更新检查是否已发送申请的函数
  const hasSentRequest = (userId: number) => {
    // 这里可以根据实际需求实现检查逻辑
    // 暂时返回 false，后续可以完善
    return false;
  };

  // 加载好友列表
  const loadFriendsList = async () => {
    try {
      const { token, user } = useAppStore.getState();
      if (!token || !user?.id) return;
      
      const response = await fetch(`https://lifechat.life/api/user/all-friends?userId=${user.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setFriendsList(data);
      }
    } catch (error) {
      console.error('加载好友列表失败:', error);
    }
  };

  // 修改添加功能菜单，添加扫码进群选项
  const renderAddMenu = () => (
    <Modal
      visible={showAddMenu}
      transparent
      animationType="fade"
      onRequestClose={() => setShowAddMenu(false)}
    >
      <TouchableOpacity 
        style={styles.menuOverlay}
        activeOpacity={1}
        onPress={() => setShowAddMenu(false)}
      >
        <View style={styles.menuContainer}>
          <TouchableOpacity 
            style={styles.menuItem}
            onPress={() => {
              setShowAddMenu(false);
              setShowAddFriendModal(true);
            }}
          >
            <View style={styles.menuIcon}>
              <Ionicons name="person-add" size={24} color="#8b5cf6" />
            </View>
            <Text style={styles.menuText}>新增好友</Text>
            <Ionicons name="chevron-forward" size={20} color="#ccc" />
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.menuItem}
            onPress={() => {
              setShowAddMenu(false);
              setShowCreateGroupModal(true);
            }}
          >
            <View style={styles.menuIcon}>
              <Ionicons name="people" size={24} color="#8b5cf6" />
            </View>
            <Text style={styles.menuText}>新建群聊</Text>
            <Ionicons name="chevron-forward" size={20} color="#ccc" />
          </TouchableOpacity>

          {/* 新增：扫码进群选项 */}
          <TouchableOpacity 
            style={styles.menuItem}
            onPress={() => {
              setShowAddMenu(false);
              showQRCodeScannerOptions();
            }}
          >
            <View style={styles.menuIcon}>
              <Ionicons name="qr-code" size={24} color="#8b5cf6" />
            </View>
            <Text style={styles.menuText}>扫码进群</Text>
            <Ionicons name="chevron-forward" size={20} color="#ccc" />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );

  // 新增：显示二维码扫描选择器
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

  // 新增：从相册选择二维码图片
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

  // 新增：统一的二维码图片处理函数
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

      // 第二步：调用后端API进行二维码识别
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

        // 刷新聊天列表
        await loadChatList();
        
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

  // 新增好友模态框
  const renderAddFriendModal = () => (
    <Modal
      visible={showAddFriendModal}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowAddFriendModal(false)}>
            <Ionicons name="close" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>新增好友</Text>
          <View style={{ width: 24 }} />
        </View>
        
        <ScrollView style={styles.modalContent}>
          {/* 搜索好友 */}
          <View style={styles.searchSection}>
            <Text style={styles.sectionTitle}>搜索好友</Text>
            <View style={styles.searchContainer}>
              <Ionicons name="search" size={20} color="#999" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="输入用户名、手机号或钱包地址"
                placeholderTextColor="#999"
                value={searchKeyword}
                onChangeText={setSearchKeyword}
                onSubmitEditing={handleSearchUser}
              />
            </View>
            <TouchableOpacity 
              style={[styles.searchButton, searching && styles.searchButtonDisabled]}
              onPress={handleSearchUser}
              disabled={searching}
            >
              <Text style={[styles.searchButtonText, searching && styles.searchButtonTextDisabled]}>
                {searching ? '搜索中...' : '搜索'}
              </Text>
            </TouchableOpacity>
          </View>
          
          {/* 搜索结果 */}
          {searchResults.length > 0 && (
            <View style={styles.searchResultsSection}>
              <Text style={styles.sectionTitle}>搜索结果 ({String(searchResults.length)})</Text>
              <View style={styles.searchResultsList}>
                {searchResults.map((user) => (
                  <View key={user.id} style={styles.searchResultItem}>
                    <View style={styles.userAvatar}>
                      {user.avatar ? (
                        <Image 
                          source={{ uri: user.avatar }} 
                          style={styles.userAvatarImage}
                        />
                      ) : (
                        <Ionicons name="person" size={24} color="#8b5cf6" />
                      )}
                    </View>
                    <View style={styles.userInfo}>
                      <Text style={styles.userName}>
                        {user.nickname || user.username || '未知用户'}
                      </Text>
                      <Text style={styles.userUsername}>
                        @{user.username || 'unknown'}
                      </Text>
                      <Text style={styles.userAddress}>
                        {user.address ? String(`${user.address.substring(0, 8)}...${user.address.substring(user.address.length - 6)}`) : ''}
                      </Text>
                    </View>
                    <View style={styles.userActions}>
                      {user.is_friend === 1 ? (
                        <View style={styles.alreadyFriendBadge}>
                          <Text style={styles.alreadyFriendText}>已是好友</Text>
                        </View>
                      ) : user.is_applied === 1 ? (
                        <View style={styles.requestSentBadge}>
                          <Text style={styles.requestSentText}>已发送</Text>
                        </View>
                      ) : (
                        <TouchableOpacity 
                          style={[styles.addFriendButton, sendingRequest === user.id && styles.addFriendButtonDisabled]}
                          onPress={() => handleSendFriendRequest(user.id)}
                          disabled={sendingRequest === user.id}
                        >
                          <Text style={[styles.addFriendButtonText, sendingRequest === user.id && styles.addFriendButtonTextDisabled]}>
                            {sendingRequest === user.id ? '发送中...' : '添加'}
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}
          
          {/* 搜索提示 */}
          {searchKeyword && searchResults.length === 0 && !searching && (
            <View style={styles.noResultsContainer}>
              <Ionicons name="search-outline" size={48} color="#ccc" />
              <Text style={styles.noResultsText}>未找到相关用户</Text>
              <Text style={styles.noResultsSubText}>请尝试其他关键词</Text>
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );

  // 修改新建群聊模态框，完善所有功能
  const renderCreateGroupModal = () => (
    <Modal
      visible={showCreateGroupModal}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowCreateGroupModal(false)}>
            <Ionicons name="close" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>新建群聊</Text>
          <TouchableOpacity 
            style={[styles.createButton, creatingGroup && styles.createButtonDisabled]}
            onPress={handleCreateGroup}
            disabled={creatingGroup}
          >
            <Text style={[styles.createButtonText, creatingGroup && styles.createButtonTextDisabled]}>
              {creatingGroup ? '创建中...' : '创建'}
            </Text>
          </TouchableOpacity>
        </View>
        
        <ScrollView style={styles.modalContent}>
          {/* 群聊信息 */}
          <View style={styles.groupInfoSection}>
            <View style={styles.groupAvatarSection}>
              <TouchableOpacity style={styles.groupAvatar}>
                <Ionicons name="camera" size={24} color="#8b5cf6" />
              </TouchableOpacity>
              <Text style={styles.changeAvatarText}>点击设置群头像</Text>
            </View>
            
            <View style={styles.groupNameSection}>
              <Text style={styles.inputLabel}>群聊名称 *</Text>
              <TextInput
                style={styles.groupNameInput}
                placeholder="请输入群聊名称"
                placeholderTextColor="#999"
                maxLength={20}
                value={groupFormData.name}
                onChangeText={(text) => setGroupFormData(prev => ({ ...prev, name: text }))}
              />
            </View>
          </View>
          
          {/* 选择好友 */}
          <View style={styles.selectFriendsSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>选择好友</Text>
              <Text style={styles.selectedCount}>
                已选择: {String(selectedFriends.length)}人
              </Text>
            </View>
            
            <View style={styles.friendsList}>
              {friendsList.length > 0 ? (
                friendsList.map((friend) => (
                  <TouchableOpacity 
                    key={friend.id} 
                    style={[
                      styles.friendItem,
                      selectedFriends.includes(friend.id) && styles.friendItemSelected
                    ]}
                    onPress={() => handleFriendSelect(friend.id)}
                  >
                    <View style={styles.friendAvatar}>
                      {friend.avatar ? (
                        <Image 
                          source={{ uri: friend.avatar }} 
                          style={styles.friendAvatarImage}
                        />
                      ) : (
                        <Ionicons name="person" size={24} color="#8b5cf6" />
                      )}
                    </View>
                    <View style={styles.friendInfo}>
                      <Text style={styles.friendName}>
                        {friend.nickname || friend.username || '未知用户'}
                      </Text>
                      <Text style={styles.friendStatus}>
                        {friend.last_login_ip ? '在线' : '离线'}
                      </Text>
                    </View>
                    <View style={styles.selectCheckbox}>
                      {selectedFriends.includes(friend.id) ? (
                        <Ionicons name="checkmark-circle" size={24} color="#8b5cf6" />
                      ) : (
                        <Ionicons name="checkmark-circle-outline" size={24} color="#ccc" />
                      )}
                    </View>
                  </TouchableOpacity>
                ))
              ) : (
                <View style={styles.noFriendsContainer}>
                  <Ionicons name="people-outline" size={48} color="#ccc" />
                  <Text style={styles.noFriendsText}>暂无好友</Text>
                  <Text style={styles.noFriendsSubText}>请先添加好友再创建群聊</Text>
                </View>
              )}
            </View>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );

  // 修改 loadChatList 函数，确保即使没有好友也能显示添加功能
  const loadChatList = async () => {
    if (!isAuthenticated || !token || !user?.id) return;
    
    try {
      setLoading(true);
      
      // 1. 获取好友列表（作为私聊显示）
      const friendsResponse = await fetch(`https://lifechat.life/api/user/all-friends?userId=${user.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      let privateChats: any[] = [];
      if (friendsResponse.ok) {
        const friendsData = await friendsResponse.json();
        console.log('获取到好友列表:', friendsData);
        
        // 将好友转换为私聊项，并获取最新消息
        for (const friend of friendsData) {
          try {
            // 获取该私聊的最新消息
            const messageResponse = await fetch(`https://lifechat.life/api/message/list?chatId=private_${friend.id}`, {
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              }
            });
            
            let lastMessage = '点击开始聊天';
            let lastMessageTime = friend.friend_since || new Date().toISOString();
            let lastSenderName = friend.nickname || friend.username;
            
            if (messageResponse.ok) {
              const messages = await messageResponse.json();
              if (messages.length > 0) {
                // 按时间排序，获取最新消息
                const sortedMessages = messages.sort((a: any, b: any) => 
                  new Date(b.time).getTime() - new Date(a.time).getTime()
                );
                const latestMessage = sortedMessages[0];
                lastMessage = latestMessage.text;
                lastMessageTime = latestMessage.time;
                lastSenderName = latestMessage.nickname || '未知用户';
              }
            }
            
            privateChats.push({
              id: `private_${friend.id}`,
              name: friend.nickname || friend.username || '未知用户',
              avatar: friend.avatar || 'https://api.dicebear.com/7.x/identicon/png?seed=default',
              is_group: false,
              lastMessage,
              time: lastMessageTime,
              unreadCount: 0,
              lastSenderName
            });
          } catch (error) {
            console.error(`获取好友 ${friend.id} 的消息失败:`, error);
            // 即使获取消息失败，也要显示好友
            privateChats.push({
              id: `private_${friend.id}`,
              name: friend.nickname || friend.username || '未知用户',
              avatar: friend.avatar || 'https://api.dicebear.com/7.x/identicon/png?seed=default',
              is_group: false,
              lastMessage: '点击开始聊天',
              time: friend.friend_since || new Date().toISOString(),
              unreadCount: 0,
              lastSenderName: friend.nickname || friend.username
            });
          }
        }
      }
      
      // 2. 获取群聊列表
      const chatResponse = await fetch(`https://lifechat.life/api/chat/list?userId=${user.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      let groupChats: any[] = [];
      if (chatResponse.ok) {
        const chatData = await chatResponse.json();
        console.log('获取到群聊列表:', chatData);
        
        // 过滤出群聊并转换为正确格式
        groupChats = chatData
          .filter((chat: any) => chat.is_group === 1)
          .map((chat: any) => ({
            id: chat.id,
            name: chat.name || '未知群聊',
            avatar: chat.avatar || 'https://api.dicebear.com/7.x/identicon/png?seed=default',
            is_group: true,
            lastMessage: chat.lastMessage || '暂无消息',
            time: chat.time || new Date().toISOString(),
            unreadCount: 0,
            lastSenderName: '群聊'
          }));
      }
      
      // 3. 合并并排序所有聊天
      const allChats = [...privateChats, ...groupChats];
      const sortedChats = allChats.sort((a, b) => {
        if (!a.time || !b.time) return 0;
        return new Date(b.time).getTime() - new Date(a.time).getTime();
      });
      
      console.log('最终聊天列表:', sortedChats);
      setChatList(sortedChats);
      
    } catch (error) {
      console.error('加载聊天列表失败:', error);
      Alert.alert('错误', '网络请求失败');
    } finally {
      setLoading(false);
    }
  };

  // 优化时间格式化函数
  const formatTime = (timeString: string | null) => {
    if (!timeString) return '';
    
    const date = new Date(timeString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffMins < 1) return '刚刚';
    if (diffMins < 60) return `${diffMins}分钟前`;
    if (diffHours < 24) return `${diffHours}小时前`;
    if (diffDays < 7) return `${diffDays}天前`;
    
    return date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' });
  };

  // 修复 renderMessagePreview 函数，确保返回的是字符串
  const renderMessagePreview = (chat: ChatListItem): string => {
    if (chat.is_group) {
      return `${chat.lastSenderName || '群聊'}: ${chat.lastMessage || '暂无消息'}`;
    } else {
      return chat.lastMessage || '点击开始聊天';
    }
  };

  // 修改 handleChatPress 函数
  const handleChatPress = (chat: ChatListItem) => {
    console.log('点击聊天:', chat);
    onChatPress(chat);
  };

  // 处理好友选择
  const handleFriendSelect = (friendId: number) => {
    setSelectedFriends(prev => {
      if (prev.includes(friendId)) {
        return prev.filter(id => id !== friendId);
      } else {
        return [...prev, friendId];
      }
    });
  };

  // 创建群聊
  const handleCreateGroup = async () => {
    if (!groupFormData.name.trim()) {
      ToastManager.error({
        title: '群聊名称不能为空',
        message: '请输入群聊名称'
      });
      return;
    }
    
    if (selectedFriends.length === 0) {
      ToastManager.error({
        title: '请选择群成员',
        message: '至少选择一个好友作为群成员'
      });
      return;
    }
    
    try {
      setCreatingGroup(true);
      const { createGroupChat } = useAppStore.getState();
      
      const groupData = {
        name: groupFormData.name.trim(),
        description: groupFormData.description.trim(),
        avatar: groupFormData.avatar,
        memberIds: selectedFriends
      };
      
      const chatId = await createGroupChat(groupData);
      
      ToastManager.success({
        title: '创建成功',
        message: '群聊已创建成功！'
      });
      
      // 重置表单
      setGroupFormData({ name: '', description: '', avatar: '' });
      setSelectedFriends([]);
      
      // 关闭模态框
      setShowCreateGroupModal(false);
      
      // 可以跳转到新创建的群聊
      // 这里需要调用父组件的回调来显示群聊
      if (onChatPress) {
        onChatPress({
          id: chatId,
          name: groupFormData.name.trim(),
          avatar: groupFormData.avatar || 'https://api.dicebear.com/7.x/identicon/png?seed=default',
          is_group: true,
          lastMessage: null,
          time: null,
          unreadCount: 0,
          lastSenderName: '群聊'
        });
      }
      
    } catch (error) {
      console.error('创建群聊失败:', error);
      ToastManager.error({
        title: '创建失败',
        message: error instanceof Error ? error.message : '未知错误'
      });
    } finally {
      setCreatingGroup(false);
    }
  };

  // 添加测试数据（当没有真实数据时显示）
  const getTestChats = (): ChatListItem[] => [
    {
      id: 'chat1',
      name: '张三',
      avatar: 'https://api.dicebear.com/7.x/identicon/png?seed=张三',
      is_group: false,
      lastMessage: '你好，最近怎么样？',
      time: new Date(Date.now() - 30 * 60 * 1000).toISOString(), // 30分钟前
      unreadCount: 2,
      lastSenderName: '张三'
    },
    {
      id: 'chat2',
      name: '李四',
      avatar: 'https://api.dicebear.com/7.x/identicon/png?seed=李四',
      is_group: false,
      lastMessage: '好的，谢谢！',
      time: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2小时前
      unreadCount: 0,
      lastSenderName: '李四'
    },
    {
      id: 'g_test_group1',
      name: '技术交流群',
      avatar: 'https://api.dicebear.com/7.x/identicon/png?seed=g_test_group1',
      is_group: true,
      lastMessage: '李四: 有人知道这个问题怎么解决吗？',
      time: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1天前
      unreadCount: 5,
      lastSenderName: '群聊'
    },
    {
      id: 'g_test_group2',
      name: '游戏群',
      avatar: 'https://api.dicebear.com/7.x/identicon/png?seed=g_test_group2',
      is_group: true,
      lastMessage: '王五: 今晚开黑吗？',
      time: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2天前
      unreadCount: 0,
      lastSenderName: '群聊'
    }
  ];

  // 添加定时刷新功能
  useEffect(() => {
    if (showCreateGroupModal) {
      loadFriendsList();
    }

    if (isAuthenticated && token && user?.id) {
      // 初始加载
      loadChatList();
      
      // 每30秒刷新一次聊天列表
      // const interval = setInterval(loadChatList, 30000);
      
      // return () => clearInterval(interval);
    } else {
      // 如果没有登录，显示测试数据
      setChatList(getTestChats());
    }
  }, [user?.id, token, isAuthenticated,showCreateGroupModal]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>加载中...</Text>
      </View>
    );
  }

  // 修复空状态显示，确保所有文本都在 Text 组件内
  if (chatList.length === 0) {
    return (
      <View style={styles.container}>
        {/* 确保加号按钮始终显示 */}
        {renderHeader()} 
        <View style={styles.emptyContainer}>
          <Ionicons name="chatbubbles-outline" size={64} color="#ccc" />
          <Text style={styles.emptyText}>暂无聊天记录</Text>
          <Text style={styles.emptySubText}>点击右上角"+"号添加好友或创建群聊</Text>
          
          {/* 添加快速操作按钮 */}
          <View style={styles.quickActions}>
            <TouchableOpacity 
              style={styles.quickActionButton}
              onPress={() => setShowAddFriendModal(true)}
            >
              <Ionicons name="person-add" size={24} color="#8b5cf6" />
              <Text style={styles.quickActionText}>添加好友</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.quickActionButton}
              onPress={() => setShowCreateGroupModal(true)}
            >
              <Ionicons name="people" size={24} color="#8b5cf6" />
              <Text style={styles.quickActionText}>创建群聊</Text>
            </TouchableOpacity>
          </View>
        </View>
        
        {/* 确保功能菜单始终可用 */}
        {renderAddMenu()}
        {renderAddFriendModal()}
        {renderCreateGroupModal()}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {renderHeader()}
      {/* 现有的聊天列表内容 */}
      <ScrollView 
        style={styles.chatList}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={loadChatList}
            colors={['#8b5cf6']}
            tintColor="#8b5cf6"
          />
        }
      >
        {chatList.map((chat) => (
          <TouchableOpacity
            key={chat.id}
            style={styles.chatItem}
            onPress={() => handleChatPress(chat)}
          >
            {/* 头像 */}
            <View style={styles.avatarContainer}>
              {chat.avatar && chat.avatar.includes('svg') ? (
                // SVG头像使用 SvgUri 组件
                <SvgUri 
                  uri={chat.avatar}
                  width={50}
                  height={50}
                  style={styles.avatar}
                  onError={(error) => {
                    console.error('SVG头像加载失败:', error);
                    // 可以在这里设置默认头像
                  }}
                />
              ) : (
                // 普通图片使用 Image 组件
                <Image 
                  source={{ uri: chat.avatar }} 
                  style={styles.avatar}
                  defaultSource={{ uri: 'https://api.dicebear.com/7.x/identicon/png?seed=default' }}
                  onError={(error) => {
                    console.error('头像加载失败:', error);
                  }}
                />
              )}
              
              {/* 群聊标识 */}
              {chat.is_group && (
                <View style={styles.groupBadge}>
                  <Ionicons name="people" size={12} color="#fff" />
                </View>
              )}
            </View>
            
            {/* 聊天信息 */}
            <View style={styles.chatInfo}>
              <View style={styles.chatHeader}>
                <Text style={styles.chatName} numberOfLines={1}>
                  {String(chat.name || '未知用户')}
                </Text>
                <Text style={styles.chatTime}>
                  {String(formatTime(chat.time) || '')}
                </Text>
              </View>
              
              <View style={styles.chatPreview}>
                <Text style={styles.lastMessage} numberOfLines={1}>
                  {String(renderMessagePreview(chat) || '')}
                </Text>
                {/* 未读消息红点 */}
                {chat.unreadCount > 0 && (
                  <View style={styles.unreadBadge}>
                    <Text style={styles.unreadText}>
                      {String(chat.unreadCount > 99 ? '99+' : String(chat.unreadCount))}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
      
      {/* 添加功能菜单 */}
      {renderAddMenu()}
      
      {/* 新增好友模态框 */}
      {renderAddFriendModal()}
      
      {/* 新建群聊模态框 */}
      {renderCreateGroupModal()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  headerButton: {
    padding: 8,
  },
  chatList: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  emptyText: {
    fontSize: 18,
    color: '#666',
    marginTop: 16,
    fontWeight: '600',
  },
  emptySubText: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
  },
  chatItem: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  groupBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#007AFF',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  chatName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    flex: 1,
    marginRight: 8,
  },
  chatTime: {
    fontSize: 12,
    color: '#999',
  },
  chatPreview: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lastMessage: {
    fontSize: 14,
    color: '#666',
    flex: 1,
    marginRight: 8,
  },
  unreadBadge: {
    backgroundColor: '#FF3B30',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  unreadText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  addButton: {
    padding: 8,
  },
  createButtonDisabled: {
    backgroundColor: '#ccc',
    opacity: 0.7,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  createButtonTextDisabled: {
    color: '#999',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  searchIcon: {
    marginRight: 10,
  },
  recommendSection: {
    paddingHorizontal: 20,
    marginBottom: 15,
  },
  recommendList: {
    //
  },
  recommendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 8,
    marginBottom: 10,
    backgroundColor: '#f9f9f9',
  },
  recommendAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  recommendInfo: {
    flex: 1,
    marginLeft: 15,
  },
  recommendName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  recommendDesc: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  addFriendButton: {
    paddingVertical: 8,
    paddingHorizontal: 15,
    backgroundColor: '#8b5cf6',
    borderRadius: 6,
  },
  addFriendButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  nearbySection: {
    paddingHorizontal: 20,
    marginBottom: 15,
  },
  nearbyList: {
    //
  },
  nearbyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 8,
    marginBottom: 10,
    backgroundColor: '#f9f9f9',
  },
  nearbyAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  nearbyInfo: {
    flex: 1,
    marginLeft: 15,
  },
  nearbyName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  nearbyDistance: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  groupInfoSection: {
    paddingHorizontal: 20,
    marginBottom: 15,
  },
  groupAvatarSection: {
    alignItems: 'center',
    marginBottom: 15,
  },
  groupAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  groupNameSection: {
    marginBottom: 15,
  },
  groupNameInput: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 15,
    fontSize: 16,
    color: '#333',
  },
  groupDescSection: {
    marginBottom: 15,
  },
  groupDescInput: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 15,
    fontSize: 16,
    color: '#333',
    minHeight: 80,
    textAlignVertical: 'top',
  },
  selectFriendsSection: {
    paddingHorizontal: 20,
    marginBottom: 15,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  selectedCount: {
    fontSize: 14,
    color: '#999',
  },
  friendsList: {
    //
  },
  friendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 8,
    marginBottom: 10,
    backgroundColor: '#f9f9f9',
  },
  friendItemSelected: {
    backgroundColor: '#e0e0e0',
  },
  friendAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  friendAvatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  friendInfo: {
    flex: 1,
    marginLeft: 15,
  },
  friendName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  friendStatus: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  selectCheckbox: {
    //
  },
  noFriendsContainer: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  noFriendsText: {
    fontSize: 16,
    color: '#999',
    marginTop: 10,
  },
  noFriendsSubText: {
    fontSize: 14,
    color: '#ccc',
    marginTop: 5,
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  // 搜索区域样式
  searchSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  
  // 搜索容器样式
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  
  // 搜索输入框样式
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 5,
    fontSize: 14,
    color: '#333',
  },
  
  // 搜索按钮样式
  searchButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#8b5cf6',
    borderRadius: 8,
    alignItems: 'center',
  },
  
  // 搜索按钮文字样式
  searchButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  
  // 模态框容器样式
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
  },
  
  // 模态框头部样式
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  
  // 模态框标题样式
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
    textAlign: 'center',
  },
  
  // 创建按钮样式
  createButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#8b5cf6',
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 80,
  },
  
  // 菜单覆盖层样式
  menuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  // 菜单容器样式
  menuContainer: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    width: '80%',
    alignItems: 'center',
  },
  
  // 菜单项样式
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 8,
    marginBottom: 10,
    width: '100%',
    backgroundColor: '#f8f9fa',
  },
  
  // 菜单图标样式
  menuIcon: {
    marginRight: 15,
  },
  
  // 菜单文字样式
  menuText: {
    fontSize: 16,
    color: '#333',
    flex: 1,
  },
  // 页面头部样式
  pageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  // 页面标题样式
  pageTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  // 更改头像文字样式
  changeAvatarText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },

  // 搜索结果区域样式
  searchResultsSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  
  // 搜索结果列表样式
  searchResultsList: {
    gap: 10,
  },
  
  // 搜索结果项样式
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 15,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
  },
  
  // 用户头像样式
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  
  // 用户头像图片样式
  userAvatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  
  // 用户信息样式
  userInfo: {
    flex: 1,
    marginLeft: 15,
  },
  
  // 用户名称样式
  userName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  
  // 用户用户名样式
  userUsername: {
    fontSize: 12,
    color: '#999',
  },
  
  // 用户地址样式
  userAddress: {
    fontSize: 10,
    color: '#999',
    fontFamily: 'monospace',
    marginTop: 2,
  },
  
  // 用户操作区域样式
  userActions: {
    marginLeft: 15,
  },
  
  // 已是好友标识样式
  alreadyFriendBadge: {
    backgroundColor: '#e8f5e8',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  
  // 已是好友文字样式
  alreadyFriendText: {
    fontSize: 12,
    color: '#52c41a',
    fontWeight: '500',
  },
  
  // 已发送申请标识样式
  requestSentBadge: {
    backgroundColor: '#fff7e6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  
  // 已发送申请文字样式
  requestSentText: {
    fontSize: 12,
    color: '#fa8c16',
    fontWeight: '500',
  },
  
  // 无结果容器样式
  noResultsContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  
  // 无结果文字样式
  noResultsText: {
    fontSize: 16,
    color: '#666',
    marginTop: 16,
    fontWeight: '500',
  },
  
  // 无结果副文字样式
  noResultsSubText: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
  },
  
  // 搜索按钮禁用状态样式
  searchButtonDisabled: {
    backgroundColor: '#ccc',
  },
  
  // 搜索按钮文字禁用状态样式
  searchButtonTextDisabled: {
    color: '#999',
  },
  
  // 添加好友按钮禁用状态样式
  addFriendButtonDisabled: {
    backgroundColor: '#ccc',
  },
  
  // 添加好友按钮文字禁用状态样式
  addFriendButtonTextDisabled: {
    color: '#999',
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 20,
    width: '100%',
  },
  quickActionButton: {
    alignItems: 'center',
    marginHorizontal: 10,
  },
  quickActionText: {
    fontSize: 12,
    color: '#333',
    marginTop: 5,
  },
});