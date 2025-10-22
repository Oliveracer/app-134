import React, { useState } from 'react';
import {
  SafeAreaView,
  View,
  ScrollView,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

// 用户数据类型
interface UserProfile {
  id: string;
  username: string;
  bio: string;
  avatar: string;
  coverImage: string;
  stats: {
    following: string;
    followers: string;
    likes: string;
  };
  isMe?: boolean;
}

// 帖子数据类型（简化版）
interface UserPost {
  id: string;
  content: string;
  image?: string;
  time: string;
  stats: {
    comments: string;
    likes: string;
    shares: string;
    favorites: string;
  };
}

// 模拟数据
const MOCK_USER: UserProfile = {
  id: '1',
  username: 'wallpapers4k',
  bio: '私信请看我置顶动态联系我 新老用户手续永久返还邀请码Lx999 推特:Qingwatyees 我在广场只有唯一小号',
  avatar: 'https://via.placeholder.com/49',
  coverImage: 'https://via.placeholder.com/375x120',
  stats: {
    following: '1,132',
    followers: '60K',
    likes: '0',
  },
  isMe: true,
};

const MOCK_POSTS: UserPost[] = [
  {
    id: '1',
    content: '微策略将出售 17.5 亿美元可转换票据以购买更多比特币，按照当前的币价.17.5亿美元可以购买19230枚BTC，足够将比特币的价格拉到10万以上',
    image: 'https://via.placeholder.com/154x208',
    time: '1小时前',
    stats: {
      comments: '12万',
      likes: '6.8万',
      shares: '25',
      favorites: '25',
    },
  },
  {
    id: '2',
    content: '微策略将出售 17.5 亿美元可转换票据以购买更多比特币，按照当前的币价.17.5亿美元可以购买19230枚BTC，足够将比特币的价格拉到10万以上',
    time: '1小时前',
    stats: {
      comments: '0',
      likes: '0',
      shares: '0',
      favorites: '0',
    },
  },
];

interface ProfilePageProps {
  user?: UserProfile;
  onClose?: () => void;
  onEditProfile?: () => void;
  onFollowToggle?: () => void;
  onPostPress?: (post: UserPost) => void;
}

export default function ProfilePage({
  user = MOCK_USER,
  onClose,
  onEditProfile,
  onFollowToggle,
  onPostPress,
}: ProfilePageProps) {
  const [activeTab, setActiveTab] = useState<'posts' | 'replies' | 'likes'>('posts');
  const [refreshing, setRefreshing] = useState(false);
  const [posts, setPosts] = useState<UserPost[]>(MOCK_POSTS);

  // 下拉刷新
  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 2000);
  }, []);

  // 渲染帖子
  const renderPost = (post: UserPost) => (
    <TouchableOpacity
      key={post.id}
      style={styles.postCard}
      onPress={() => onPostPress?.(post)}
      activeOpacity={0.95}
    >
      <View style={styles.postHeader}>
        <Image source={{ uri: user.avatar }} style={styles.postAvatar} />
        <View style={styles.postHeaderRight}>
          <View style={styles.postHeaderTop}>
            <Text style={styles.postAuthor}>{user.username}</Text>
            <TouchableOpacity>
              <Ionicons name="ellipsis-horizontal" size={24} color="#0A130F" />
            </TouchableOpacity>
          </View>
          <Text style={styles.postTime}>{post.time}</Text>
        </View>
      </View>

      <Text style={styles.postContent}>{post.content}</Text>

      {post.image && (
        <Image source={{ uri: post.image }} style={styles.postImage} resizeMode="cover" />
      )}

      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Ionicons name="chatbubble-outline" size={18} color="#7A8080" />
          <Text style={styles.statText}>{post.stats.comments}</Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons name="heart-outline" size={18} color="#7A8080" />
          <Text style={styles.statText}>{post.stats.likes}</Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons name="repeat-outline" size={18} color="#7A8080" />
          <Text style={styles.statText}>{post.stats.shares}</Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons name="bookmark-outline" size={18} color="#7A8080" />
          <Text style={styles.statText}>{post.stats.favorites}</Text>
        </View>
      </View>

      <View style={styles.postDivider} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {/* 封面和头像 */}
        <View style={styles.coverContainer}>
          <Image source={{ uri: user.coverImage }} style={styles.coverImage} />
          <View style={styles.headerButtons}>
            <TouchableOpacity onPress={onClose} style={styles.headerButton}>
              <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <View style={styles.headerButtonsRight}>
              <TouchableOpacity style={styles.headerButton}>
                <Ionicons name="search-outline" size={24} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.headerButton}>
                <Ionicons name="ellipsis-horizontal" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
          <Image source={{ uri: user.avatar }} style={styles.avatar} />
        </View>

        {/* 编辑/关注按钮 */}
        <View style={styles.actionButtonContainer}>
          {user.isMe ? (
            <TouchableOpacity style={styles.editButton} onPress={onEditProfile}>
              <Text style={styles.editButtonText}>编辑</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.followButton} onPress={onFollowToggle}>
              <Text style={styles.followButtonText}>关注</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* 用户信息 */}
        <View style={styles.userInfo}>
          <Text style={styles.username}>{user.username}</Text>
          <Text style={styles.bio}>{user.bio}</Text>

          {/* 统计数据 */}
          <View style={styles.statsContainer}>
            <View style={styles.statGroup}>
              <Text style={styles.statValue}>{user.stats.following}</Text>
              <Text style={styles.statLabel}>关注</Text>
            </View>
            <View style={styles.statGroup}>
              <Text style={styles.statValue}>{user.stats.followers}</Text>
              <Text style={styles.statLabel}>粉丝</Text>
            </View>
            <View style={styles.statGroup}>
              <Text style={styles.statValue}>{user.stats.likes}</Text>
              <Text style={styles.statLabel}>点赞</Text>
            </View>
          </View>
        </View>

        {/* Tab导航 */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={styles.tab}
            onPress={() => setActiveTab('posts')}
          >
            <Text style={[styles.tabText, activeTab === 'posts' && styles.tabTextActive]}>
              帖子
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.tab}
            onPress={() => setActiveTab('replies')}
          >
            <Text style={[styles.tabText, activeTab === 'replies' && styles.tabTextActive]}>
              回复
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.tab}
            onPress={() => setActiveTab('likes')}
          >
            <Text style={[styles.tabText, activeTab === 'likes' && styles.tabTextActive]}>
              喜欢
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tab指示器 */}
        <View style={styles.tabIndicatorContainer}>
          <View
            style={[
              styles.tabIndicator,
              {
                marginLeft:
                  activeTab === 'posts' ? 0 : activeTab === 'replies' ? '33.33%' : '66.66%',
              },
            ]}
          />
        </View>

        {/* 帖子列表 */}
        <View style={styles.postsContainer}>{posts.map(renderPost)}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
  },
  coverContainer: {
    position: 'relative',
  },
  coverImage: {
    width: '100%',
    height: 120,
    backgroundColor: '#7A8080',
  },
  headerButtons: {
    position: 'absolute',
    top: 13,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
  },
  headerButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerButtonsRight: {
    flexDirection: 'row',
  },
  avatar: {
    width: 49,
    height: 49,
    borderRadius: 24.5,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    position: 'absolute',
    bottom: -24,
    left: 16,
  },
  actionButtonContainer: {
    alignItems: 'flex-end',
    paddingHorizontal: 15,
    marginTop: 12,
  },
  editButton: {
    backgroundColor: '#E9E9E9',
    borderRadius: 27,
    paddingVertical: 8,
    paddingHorizontal: 24,
  },
  editButtonText: {
    color: '#0A130F',
    fontSize: 11,
    fontWeight: '600',
  },
  followButton: {
    backgroundColor: '#0A130F',
    borderRadius: 27,
    paddingVertical: 8,
    paddingHorizontal: 24,
  },
  followButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  userInfo: {
    paddingHorizontal: 14,
    marginTop: 12,
  },
  username: {
    color: '#0A0F13',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  bio: {
    color: '#0A130F',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 13,
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 32,
  },
  statValue: {
    color: '#0A0F13',
    fontSize: 12,
    fontWeight: 'bold',
    marginRight: 6,
  },
  statLabel: {
    color: '#7A8080',
    fontSize: 11,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingTop: 13,
    marginTop: 6,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingBottom: 12,
  },
  tabText: {
    color: '#7A8080',
    fontSize: 13,
    fontWeight: 'bold',
  },
  tabTextActive: {
    color: '#0A130F',
  },
  tabIndicatorContainer: {
    height: 2,
    backgroundColor: '#F0F0F0',
  },
  tabIndicator: {
    width: '33.33%',
    height: 2,
    backgroundColor: '#8b5cf6',
  },
  postsContainer: {
    marginTop: 5,
  },
  postCard: {
    paddingHorizontal: 14,
    paddingTop: 13,
  },
  postHeader: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  postAvatar: {
    width: 35,
    height: 35,
    borderRadius: 17.5,
    marginRight: 7,
  },
  postHeaderRight: {
    flex: 1,
  },
  postHeaderTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  postAuthor: {
    color: '#0A130F',
    fontSize: 14,
    fontWeight: '600',
  },
  postTime: {
    color: '#7A8080',
    fontSize: 11,
  },
  postContent: {
    color: '#0A130F',
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 10,
    marginLeft: 44,
  },
  postImage: {
    width: 154,
    height: 208,
    borderRadius: 8,
    marginBottom: 8,
    marginLeft: 44,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 44,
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
  postDivider: {
    height: 1,
    backgroundColor: '#E9E9E9',
    marginLeft: 44,
  },
});
