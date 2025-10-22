import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  ScrollView,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fetchPosts, formatNumber, formatTime, type Post } from './api';
import { useAppStore } from '@/app/(socialtabs)/store';

interface HomePageProps {
  onPostPress?: (post: Post) => void;
  onCreatePost?: () => void;
  onUserPress?: (userId: string) => void;
}

export default function HomePage({ onPostPress, onCreatePost, onUserPress }: HomePageProps) {
  const [activeTab, setActiveTab] = useState<'discover' | 'following'>('following');
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [posts, setPosts] = useState<Post[]>([]);
  const [page, setPage] = useState(1);

  // 从store获取token
  const { token } = useAppStore();

  // 初始加载数据
  useEffect(() => {
    loadPosts(true);
  }, [activeTab]);

  // 加载帖子数据
  const loadPosts = async (isRefresh: boolean = false) => {
    try {
      if (isRefresh) {
        setLoading(true);
        setPage(1);
      }

      const newPosts = await fetchPosts(token || undefined, isRefresh ? 1 : page, 20);

      if (isRefresh) {
        setPosts(newPosts);
      } else {
        setPosts((prev) => [...prev, ...newPosts]);
      }

      if (!isRefresh) {
        setPage((prev) => prev + 1);
      }
    } catch (error) {
      console.error('加载帖子失败:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // 下拉刷新
  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    loadPosts(true);
  }, [activeTab]);

  // 渲染帖子卡片
  const renderPost = (post: Post) => (
    <TouchableOpacity
      key={post.id}
      style={styles.postCard}
      onPress={() => onPostPress?.(post)}
      activeOpacity={0.95}
    >
      {/* 用户信息栏 */}
      <View style={styles.postHeader}>
        <TouchableOpacity
          style={styles.userInfo}
          onPress={() => onUserPress?.(post.author.id)}
        >
          <Image source={{ uri: post.author.avatar }} style={styles.avatar} />
          <View style={styles.userDetails}>
            <Text style={styles.userName}>{post.author.name}</Text>
            <Text style={styles.postTime}>{formatTime(post.createdAt)}</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity style={styles.moreButton}>
          <Ionicons name="ellipsis-horizontal" size={24} color="#0A130F" />
        </TouchableOpacity>
      </View>

      {/* 帖子内容 */}
      <Text style={styles.postContent} numberOfLines={10}>
        {post.content}
      </Text>

      {/* 帖子图片 */}
      {post.images && post.images.length > 0 && (
        <View style={styles.imagesContainer}>
          {post.images.slice(0, 1).map((image, index) => (
            <Image
              key={index}
              source={{ uri: image }}
              style={styles.postImage}
              resizeMode="cover"
            />
          ))}
        </View>
      )}

      {/* 视频缩略图 */}
      {post.video && (
        <View style={styles.videoContainer}>
          <Image
            source={{ uri: post.video.thumbnail }}
            style={styles.videoThumbnail}
            resizeMode="cover"
          />
          <View style={styles.videoOverlay}>
            <Ionicons name="play-circle" size={48} color="rgba(255,255,255,0.9)" />
          </View>
        </View>
      )}

      {/* 互动数据 */}
      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Ionicons name="chatbubble-outline" size={18} color="#7A8080" />
          <Text style={styles.statText}>{formatNumber(post.stats.comments)}</Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons
            name={post.isLiked ? 'heart' : 'heart-outline'}
            size={18}
            color={post.isLiked ? '#ff6b6b' : '#7A8080'}
          />
          <Text style={styles.statText}>{formatNumber(post.stats.likes)}</Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons name="repeat-outline" size={18} color="#7A8080" />
          <Text style={styles.statText}>{formatNumber(post.stats.shares)}</Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons
            name={post.isBookmarked ? 'bookmark' : 'bookmark-outline'}
            size={18}
            color={post.isBookmarked ? '#8b5cf6' : '#7A8080'}
          />
          <Text style={styles.statText}>{formatNumber(post.stats.bookmarks)}</Text>
        </View>
      </View>

      {/* 分割线 */}
      <View style={styles.divider} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* 顶部导航栏 */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.avatarButton}>
          <Ionicons name="person-circle-outline" size={32} color="#0A130F" />
        </TouchableOpacity>

        <View style={styles.tabBar}>
          <TouchableOpacity style={styles.tab} onPress={() => setActiveTab('discover')}>
            <Text style={[styles.tabText, activeTab === 'discover' && styles.tabTextActive]}>
              发现
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.tab} onPress={() => setActiveTab('following')}>
            <Text style={[styles.tabText, activeTab === 'following' && styles.tabTextActive]}>
              关注
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.iconButton}>
            <Ionicons name="search-outline" size={24} color="#0A130F" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconButton}>
            <Ionicons name="notifications-outline" size={24} color="#0A130F" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Tab指示器 */}
      <View style={styles.tabIndicatorContainer}>
        <View
          style={[
            styles.tabIndicator,
            { marginLeft: activeTab === 'discover' ? '25%' : '75%', transform: [{ translateX: -17 }] },
          ]}
        />
      </View>

      {/* 帖子列表 */}
      {loading && posts.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#8b5cf6" />
          <Text style={styles.loadingText}>加载中...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          showsVerticalScrollIndicator={false}
        >
          {posts.length > 0 ? (
            posts.map(renderPost)
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="chatbubbles-outline" size={64} color="#E9E9E9" />
              <Text style={styles.emptyText}>暂无内容</Text>
              <Text style={styles.emptySubText}>下拉刷新或关注更多用户</Text>
            </View>
          )}
        </ScrollView>
      )}

      {/* 右下角浮动按钮组 */}
      <View style={styles.floatingButtons}>
        <TouchableOpacity style={styles.floatingButton}>
          <Ionicons name="videocam-outline" size={20} color="#000" />
          <Text style={styles.floatingButtonText}>直播</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.floatingButton}>
          <Ionicons name="people-outline" size={20} color="#000" />
          <Text style={styles.floatingButtonText}>会议</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.createPostButton} onPress={onCreatePost}>
          <Ionicons name="create-outline" size={24} color="#fff" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
  },
  avatarButton: {
    marginRight: 12,
  },
  tabBar: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 40,
  },
  tab: {
    paddingVertical: 8,
  },
  tabText: {
    color: '#7A8080',
    fontSize: 16,
  },
  tabTextActive: {
    color: '#0A130F',
    fontSize: 16,
    fontWeight: 'bold',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabIndicatorContainer: {
    height: 2,
    backgroundColor: '#F0F0F0',
  },
  tabIndicator: {
    width: 34,
    height: 2,
    backgroundColor: '#0A130F',
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  loadingText: {
    marginTop: 12,
    color: '#7A8080',
    fontSize: 14,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 100,
    paddingHorizontal: 40,
  },
  emptyText: {
    marginTop: 16,
    color: '#7A8080',
    fontSize: 16,
    fontWeight: '600',
  },
  emptySubText: {
    marginTop: 8,
    color: '#B4B4B4',
    fontSize: 14,
  },
  postCard: {
    paddingHorizontal: 14,
    paddingTop: 14,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 35,
    height: 35,
    borderRadius: 17.5,
    marginRight: 8,
    backgroundColor: '#E9E9E9',
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    color: '#0A130F',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  postTime: {
    color: '#7A8080',
    fontSize: 11,
  },
  moreButton: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  postContent: {
    color: '#0A130F',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 10,
  },
  imagesContainer: {
    marginBottom: 10,
  },
  postImage: {
    width: '100%',
    maxWidth: 300,
    height: 200,
    borderRadius: 8,
    backgroundColor: '#F0F0F0',
  },
  videoContainer: {
    position: 'relative',
    marginBottom: 10,
  },
  videoThumbnail: {
    width: '100%',
    maxWidth: 300,
    height: 200,
    borderRadius: 8,
    backgroundColor: '#F0F0F0',
  },
  videoOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: 8,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 52,
  },
  statText: {
    color: '#7A8080',
    fontSize: 11,
    marginLeft: 4,
  },
  divider: {
    height: 1,
    backgroundColor: '#E9E9E9',
  },
  floatingButtons: {
    position: 'absolute',
    bottom: 20,
    right: 15,
    alignItems: 'center',
  },
  floatingButton: {
    alignItems: 'center',
    marginBottom: 14,
  },
  floatingButtonText: {
    color: '#000',
    fontSize: 12,
    marginTop: 4,
  },
  createPostButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#21C161',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
});
