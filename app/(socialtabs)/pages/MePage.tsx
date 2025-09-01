// 我的页面
import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SvgUri } from 'react-native-svg'; // 添加SVG支持
import { formatAddress } from '@/utils/format';
import { ToastManager } from '@/utils/toast';
import type { User } from '@/app/(socialtabs)/store';
import { router } from 'expo-router';
import { useColorScheme } from '@/hooks/useColorScheme';

interface MePageProps {
  user: User | null;
  isAuthenticated: boolean;
  onEditProfilePress: () => void;
  onLogoutPress: () => void;
  onLoginPress: () => void;
  renderTestButton: () => React.ReactNode;
}

export const MePage: React.FC<MePageProps> = ({
  user,
  isAuthenticated,
  onEditProfilePress,
  onLogoutPress,
  onLoginPress,
  renderTestButton
}) => {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  
  // 新增：头像渲染函数，支持SVG和普通图片
  const renderAvatar = () => {
    if (isAuthenticated && user?.avatar && 
        user.avatar !== '' && 
        user.avatar !== null && 
        user.avatar !== undefined) {
      
      // 检查是否是SVG格式
      if (user.avatar.includes('svg')) {
        return (
          <SvgUri 
            uri={user.avatar}
            width={80}
            height={80}
            style={styles.profileAvatarImage}
            onError={(error) => {
              console.error('SVG头像加载失败:', error);
              // 可以在这里设置一个默认头像
            }}
          />
        );
      } else {
        // 普通图片格式
        return (
          <Image 
            source={{ uri: user.avatar }} 
            style={styles.profileAvatarImage}
            onError={(error) => {
              console.error('头像加载失败:', error);
              // 可以在这里设置一个默认头像
            }}
            onLoad={() => {
              console.log('头像加载成功:', user.avatar);
            }}
          />
        );
      }
    }
    
    // 没有头像时显示默认图标
    return <Ionicons name="person" size={48} color="#8b5cf6" />;
  };

  return (
    <View style={styles.pageContent}>
      {/* 我的页面头部 */}
      <View style={styles.pageHeader}>
        <Text style={styles.pageTitle}>我</Text>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <View style={styles.backButtonContent}>
            <Ionicons name="arrow-back" size={20} color={isDark ? '#fff' : '#333'} />
            <Text style={[styles.backButtonText, { color: isDark ? '#fff' : '#333' }]}>返回首页</Text>
          </View>
        </TouchableOpacity>
      </View>
      
      <ScrollView 
        style={styles.profileSection}
        contentContainerStyle={[styles.profileSectionContent, { alignItems: 'center' }]}
      >
        <TouchableOpacity 
          style={styles.profileAvatar}
          onPress={onEditProfilePress}
        >
          {renderAvatar()}
        </TouchableOpacity>
        
        <Text style={styles.profileName}>
          {isAuthenticated && user?.nickname ? user.nickname : '未登录'}
        </Text>
        
        <View style={styles.statusContainer}>
          <Text style={styles.profileStatus}>
            {isAuthenticated ? '在线' : '离线'}
          </Text>
          {isAuthenticated && (
            <TouchableOpacity 
              style={styles.logoutButton}
              onPress={onLogoutPress}
            >
              <Ionicons name="log-out-outline" size={20} color="#ff4444" />
              <Text style={styles.logoutText}>登出</Text>
            </TouchableOpacity>
          )}
        </View>
        
        {isAuthenticated && user?.address && (
          <Text style={styles.profileAddress}>
            {formatAddress(user.address)}
          </Text>
        )}
        
        {!isAuthenticated && (
          <TouchableOpacity 
            style={styles.loginButton}
            onPress={onLoginPress}
          >
            <Text style={styles.loginButtonText}>点击登录</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
      
      <View style={styles.menuList}>
        <TouchableOpacity 
          style={styles.menuItem}
          onPress={onEditProfilePress}
        >
          <Ionicons name="create-outline" size={20} color="#666" />
          <Text style={styles.menuText}>编辑资料</Text>
          <Ionicons name="chevron-forward" size={16} color="#ccc" />
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.menuItem}
          onPress={() => {
            if (isAuthenticated) {
              ToastManager.info({
                title: '设置',
                message: '设置功能开发中...',
              });
            } else {
              ToastManager.error({
                title: '请先登录',
                message: '登录后才能使用设置功能',
              });
            }
          }}
        >
          <Ionicons name="settings-outline" size={20} color="#666" />
          <Text style={styles.menuText}>设置</Text>
          <Ionicons name="chevron-forward" size={16} color="#ccc" />
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.menuItem}
          onPress={() => {
            ToastManager.info({
              title: '帮助',
              message: '帮助功能开发中...',
            });
          }}
        >
          <Ionicons name="help-circle-outline" size={20} color="#666" />
          <Text style={styles.menuText}>帮助</Text>
          <Ionicons name="chevron-forward" size={16} color="#ccc" />
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.menuItem}
          onPress={() => {
            ToastManager.info({
              title: '关于',
              message: 'LifeChain v1.0.0\n基于区块链的社交应用',
            });
          }}
        >
          <Ionicons name="information-circle-outline" size={20} color="#666" />
          <Text style={styles.menuText}>关于</Text>
          <Ionicons name="chevron-forward" size={16} color="#ccc" />
        </TouchableOpacity>
      </View>
      
      {/* {renderTestButton()} */}
    </View>
  );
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
  backButton: {
    padding: 5,
  },
  backButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#fee2e2',
    borderRadius: 16,
  },
  logoutText: {
    fontSize: 12,
    color: '#ff4444',
    fontWeight: '600',
  },
  profileSection: {
    flex: 1,
  },
  profileSectionContent: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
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
    // 为SVG添加背景色，确保在加载时可见
    backgroundColor: '#f0f0f0',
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
  profileAddress: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
    fontFamily: 'monospace',
  },
  loginButton: {
    backgroundColor: '#8b5cf6',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginTop: 15,
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  menuList: {
    padding: 20,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  menuText: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    marginLeft: 15,
  },
});