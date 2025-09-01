// 通讯录页面
import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert, StyleSheet, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SvgUri } from 'react-native-svg'; // 添加SVG支持
import { useAppStore } from '@/app/(socialtabs)/store';

interface ContactsPageProps {
  onContactPress: (contact: any) => void;
  onGroupPress: (group: any) => void;
}

export const ContactsPage: React.FC<ContactsPageProps> = ({ onContactPress, onGroupPress }) => {
  const [friends, setFriends] = useState([]);
  const [groups, setGroups] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showGroups, setShowGroups] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  
  const { user, token, isAuthenticated } = useAppStore();

  // 模拟群聊数据
  const mockGroups = [
    { id: '1', name: '技术交流群', avatar: null, participants: 15, lastMessage: '有人知道这个问题怎么解决吗？' },
    { id: '2', name: '游戏群', avatar: null, participants: 8, lastMessage: '今晚开黑吗？' },
    { id: '3', name: '学习交流群', avatar: null, participants: 12, lastMessage: '分享一个学习心得' },
    { id: '4', name: '生活群', avatar: null, participants: 20, lastMessage: '今天天气不错' }
  ];

  // 模拟通知数据
  const mockNotifications = [
    { id: '1', type: 'friend_request', title: '好友申请', content: '王七请求添加您为好友', time: '2小时前', avatar: null },
    { id: '2', type: 'group_invite', title: '群组邀请', content: '您被邀请加入"学习交流群"', time: '1天前', avatar: null },
    { id: '3', type: 'system', title: '系统通知', content: '您的账号已通过实名认证', time: '3天前', avatar: null }
  ];

  // 加载好友列表
  const loadFriends = async () => {
    if (!isAuthenticated || !token || !user?.id) return;
    
    try {
      const response = await fetch(`https://lifechat.life/api/user/all-friends?userId=${user.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setFriends(data);
      }
    } catch (error) {
      console.error('加载好友失败:', error);
    } finally {
        setLoading(false);
    }
  };

  // 加载通知列表
  const loadNotifications = async () => {
    if (!isAuthenticated || !token || !user?.id) return;
    
    try {
      const response = await fetch(`https://lifechat.life/api/user/friend-requests?user_id=${user.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setNotifications(data);
      }
    } catch (error) {
      console.error('加载通知失败:', error);
    } finally {
        setLoading(false);
    }
  };

  // 处理好友申请
  const handleFriendRequest = async (requestId: number, action: 'accept' | 'reject') => {
    if (!isAuthenticated || !token) return;
    
    try {
        setLoading(true);
        const response = await fetch('https://lifechat.life/api/user/handle-friend-request', {
            method: 'POST',
            headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
            },
            body: JSON.stringify({ request_id: requestId, action })
        });
        
        if (response.ok) {
            Alert.alert('操作成功', action === 'accept' ? '已同意好友申请' : '已拒绝好友申请');
            loadNotifications(); // 重新加载通知
            if (action === 'accept') {
            loadFriends(); // 重新加载好友列表
            }
        }
    } catch (error) {
      console.error('处理好友申请失败:', error);
      Alert.alert('操作失败', '网络错误，请重试');
    } finally {
        setLoading(false);
    }
  };

  // 修复加载群聊函数
  const loadGroups = async () => {
    if (!isAuthenticated || !token || !user?.id) return;
    
    try {
      setLoading(true);
      const response = await fetch(`https://lifechat.life/api/chat/list?userId=${user.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('获取到聊天列表:', data);
        
        // 修复：使用 is_group 字段过滤群聊
        const groupChats = data.filter((chat: any) => chat.is_group === 1);
        console.log('过滤后的群聊列表:', groupChats);
        setGroups(groupChats);
      } else {
        console.error('获取群聊列表失败:', response.status);
      }
    } catch (error) {
      console.error('加载群聊失败:', error);
    } finally {
      setLoading(false);
    }
  };
  

  useEffect(() => {
    loadFriends();
    loadNotifications();
    loadGroups();
  }, [user?.id, isAuthenticated, token]);

  // 按拼音首字母分组好友
  const groupFriendsByPinyin = () => {
    const groups: { [key: string]: any[] } = {};
    
    friends.forEach((friend: any) => {
      const name = friend.nickname || friend.username || '未知';
      const firstChar = name.charAt(0).toUpperCase();
      const pinyin = getPinyinFirstChar(firstChar);
      
      if (!groups[pinyin]) {
        groups[pinyin] = [];
      }
      groups[pinyin].push(friend);
    });
    
    // 按拼音排序
    return Object.keys(groups).sort().map(key => ({
      letter: key,
      friends: groups[key].sort((a, b) => {
        const nameA = (a.nickname || a.username || '').toLowerCase();
        const nameB = (b.nickname || b.username || '').toLowerCase();
        return nameA.localeCompare(nameB);
      })
    }));
  };

  // 简单的拼音首字母获取（这里用简化版本）
  const getPinyinFirstChar = (char: string) => {
    const pinyinMap: { [key: string]: string } = {
      '阿': 'A', '八': 'B', '擦': 'C', '搭': 'D', '蛾': 'E', '发': 'F', '噶': 'G', '哈': 'H',
      '伊': 'I', '基': 'J', '喀': 'K', '垃': 'L', '妈': 'M', '拿': 'N', '哦': 'O', '啪': 'P',
      '期': 'Q', '然': 'R', '撒': 'S', '塌': 'T', '乌': 'U', '蛙': 'V', '哇': 'W', '夕': 'X',
      '丫': 'Y', '咋': 'Z'
    };
    
    if (/[A-Za-z]/.test(char)) {
      return char.toUpperCase();
    }
    
    return pinyinMap[char] || char.toUpperCase();
  };

  const groupedFriends = groupFriendsByPinyin();

  // 新增：头像渲染函数，支持SVG和普通图片
  const renderAvatar = (avatarUrl: string | null, size: number = 50, fallbackIcon: keyof typeof Ionicons.glyphMap = 'person') => {
    if (avatarUrl && avatarUrl !== '' && avatarUrl !== null && avatarUrl !== undefined) {
      // 检查是否是SVG格式
      if (avatarUrl.includes('svg')) {
        return (
          <SvgUri 
            uri={avatarUrl}
            width={size}
            height={size}
            style={styles.avatarImage}
            onError={(error) => {
              console.error('SVG头像加载失败:', error);
            }}
          />
        );
      } else {
        // 普通图片格式
        return (
          <Image 
            source={{ uri: avatarUrl }} 
            style={styles.avatarImage}
            onError={(error) => {
              console.error('头像加载失败:', error);
            }}
            onLoad={() => {
              console.log('头像加载成功:', avatarUrl);
            }}
          />
        );
      }
    }
    
    // 没有头像时显示默认图标
    return <Ionicons name={fallbackIcon} size={size * 0.48} color="#8b5cf6" />;
  };

  // 修复群聊列表渲染，使用真实数据而不是模拟数据
  const renderGroups = () => (
    <View style={styles.pageContent}>
      <View style={styles.pageHeader}>
        <TouchableOpacity onPress={() => setShowGroups(false)}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>群聊</Text>
        <View style={{ width: 24 }} />
      </View>
      
      <ScrollView style={styles.content}>
        {groups.length > 0 ? (
          groups.map((group: any) => (
            <TouchableOpacity 
              key={group.id} 
              style={styles.contactItem}
              onPress={() => {
                Alert.alert(
                  '功能开发中',
                  `点击群聊 "${group.name}" 的聊天功能正在开发中，敬请期待！`,
                  [{ text: '知道了', style: 'default' }]
                );
              }}
            >
              <View style={styles.avatar}>
                {renderAvatar(group.avatar, 50, 'people')}
              </View>
              <View style={styles.contactInfo}>
                <Text style={styles.contactName}>{group.name}</Text>
                <Text style={styles.contactStatus}>
                  {group.lastMessage ? group.lastMessage : '暂无消息'}
                </Text>
                {group.time && (
                  <Text style={styles.contactTime}>{group.time}</Text>
                )}
              </View>
              <Ionicons name="chevron-forward" size={20} color="#999" />
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.emptySection}>
            <Text style={styles.emptyText}>暂无群聊</Text>
            <Text style={styles.emptySubText}>您还没有加入任何群聊</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );

  // 修复通知列表渲染，使用真实数据
  const renderNotifications = () => (
    <View style={styles.pageContent}>
      <View style={styles.pageHeader}>
        <TouchableOpacity onPress={() => setShowNotifications(false)}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>通知</Text>
        <View style={{ width: 24 }} />
      </View>
      
      <ScrollView style={styles.content}>
        {notifications.length > 0 ? (
          notifications.map((notification: any) => (
            <View key={notification.id} style={styles.notificationItem}>
              <View style={styles.avatar}>
                {renderAvatar(notification.avatar, 50, 'notifications')}
              </View>
              <View style={styles.notificationInfo}>
                <Text style={styles.notificationTitle}>好友申请</Text>
                <Text style={styles.notificationText}>
                  {notification.nickname || notification.username || '未知用户'} 请求添加您为好友
                </Text>
                <Text style={styles.notificationTime}>
                  {notification.create_time ? new Date(notification.create_time).toLocaleString() : '刚刚'}
                </Text>
              </View>
              <View style={styles.notificationActions}>
                <TouchableOpacity 
                  style={[styles.actionButton, styles.acceptButton]}
                  onPress={() => handleFriendRequest(notification.id, 'accept')}
                >
                  <Text style={styles.acceptButtonText}>同意</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.actionButton, styles.rejectButton]}
                  onPress={() => handleFriendRequest(notification.id, 'reject')}
                >
                  <Text style={styles.rejectButtonText}>拒绝</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        ) : (
          <View style={styles.emptySection}>
            <Text style={styles.emptyText}>暂无通知</Text>
            <Text style={styles.emptySubText}>您还没有收到任何通知</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );

  // 修复主通讯录渲染
  const renderMainContacts = () => (
    <View style={styles.pageContent}>
      <View style={styles.pageHeader}>
        <Text style={styles.pageTitle}>通讯录</Text>
      </View>
      
      <ScrollView style={styles.content}>
        {/* 功能区域 */}
        <View style={styles.functionSection}>
          <TouchableOpacity 
            style={styles.functionItem}
            onPress={() => setShowGroups(true)}
          >
            <View style={styles.functionIcon}>
              <Ionicons name="people" size={24} color="#8b5cf6" />
            </View>
            <Text style={styles.functionText}>群聊 ({groups.length})</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.functionItem}
            onPress={() => setShowNotifications(true)}
          >
            <View style={styles.functionIcon}>
              <Ionicons name="notifications" size={24} color="#8b5cf6" />
            </View>
            <Text style={styles.functionText}>通知 ({notifications.length})</Text>
          </TouchableOpacity>
        </View>

        {/* 好友列表 - 按拼音分组 */}
        {groupedFriends.length > 0 ? (
          groupedFriends.map((group) => (
            <View key={group.letter} style={styles.section}>
              <Text style={styles.sectionTitle}>{group.letter}</Text>
              {group.friends.map((friend: any) => (
                <TouchableOpacity 
                  key={friend.id} 
                  style={styles.contactItem}
                  onPress={() => {
                    Alert.alert(
                      '功能开发中',
                      `点击好友 "${friend.nickname || friend.username}" 的聊天功能正在开发中，敬请期待！`,
                      [{ text: '知道了', style: 'default' }]
                    );
                  }}
                >
                  <View style={styles.avatar}>
                    {renderAvatar(friend.avatar, 50, 'person')}
                  </View>
                  <View style={styles.contactInfo}>
                    <Text style={styles.contactName}>{friend.nickname || friend.username}</Text>
                    <Text style={styles.contactStatus}>在线</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#999" />
                </TouchableOpacity>
              ))}
            </View>
          ))
        ) : (
          <View style={styles.emptySection}>
            <Text style={styles.emptyText}>暂无好友</Text>
            <Text style={styles.emptySubText}>快去添加好友吧</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );

  // 根据状态渲染不同内容
  if (showGroups) {
    return renderGroups();
  }
  
  if (showNotifications) {
    return renderNotifications();
  }

  return renderMainContacts();
};

const styles = StyleSheet.create({
  pageContent: {
    flex: 1,
  },
  pageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  content: {
    flex: 1,
  },
  // 功能区域样式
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
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    padding: 20,
    paddingBottom: 10,
    backgroundColor: '#f8f9fa',
  },
  notificationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    marginHorizontal: 20,
    marginBottom: 10,
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
  },
  notificationInfo: {
    flex: 1,
    marginLeft: 15,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  notificationText: {
    fontSize: 14,
    color: '#333',
    marginBottom: 2,
  },
  notificationTime: {
    fontSize: 12,
    color: '#999',
  },
  notificationActions: {
    flexDirection: 'row',
  },
  actionButton: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    marginLeft: 10,
  },
  acceptButton: {
    backgroundColor: '#28a745',
  },
  rejectButton: {
    backgroundColor: '#dc3545',
  },
  acceptButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  rejectButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    marginHorizontal: 20,
    marginBottom: 10,
    backgroundColor: '#fff',
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
    overflow: 'hidden',
  },
  avatarImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    // 为SVG添加背景色，确保在加载时可见
    backgroundColor: '#f0f0f0',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#8b5cf6',
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  contactStatus: {
    fontSize: 12,
    color: '#666',
  },
  contactTime: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  // 空状态样式
  emptySection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 50,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginBottom: 5,
  },
  emptySubText: {
    fontSize: 14,
    color: '#ccc',
  },
});