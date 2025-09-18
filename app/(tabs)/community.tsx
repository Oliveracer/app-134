import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, Image, TouchableOpacity, FlatList, StyleSheet, RefreshControl, ActivityIndicator, Dimensions, Animated } from 'react-native';
import { router } from 'expo-router';

interface CommunityScreenProps {
  onPageChange?: (page: 'square' | 'page3') => void;
}

interface Article {
  id: string;
  author: {
    id: string;
    name: string;
    avatar: string;
  };
  content: string;
  images?: string[];
  videos?: {
    url: string;
    duration: string;
    thumbnail: string;
  }[];
  timestamp: string;
  interactions: {
    likes: number;
    comments: number;
    shares: number;
    bookmarks: number;
    isLiked: boolean;
    isBookmarked: boolean;
  };
}

type TabType = 'discover' | 'following';

// 媒体内容验证和处理函数
const validateImageFormat = (images: string[]): boolean => {
  // 验证图片格式和数量
  return images.length <= 3 && images.length > 0;
};

const validateVideoFormat = (videos: any[]): boolean => {
  // 验证视频格式
  return videos.length <= 1;
};

const getOptimalImageSize = (imageCount: number): { width: number; height: number } => {
  switch (imageCount) {
    case 1:
      return { width: 303, height: 208 };
    case 2:
      return { width: 151, height: 154 };
    case 3:
      return { width: 100, height: 102 };
    default:
      return { width: 303, height: 208 };
  }
};

const renderMediaContent = (item: Article): React.ReactElement | null => {
  if (item.videos && item.videos.length > 0) {
    return (
      <View style={styles.videoContainer}>
        <View style={styles.videoWrapper}>
          <Image
            source={{ uri: item.videos[0].thumbnail }}
            style={styles.videoThumbnail}
          />
          <View style={styles.videoOverlay}>
            <View style={styles.playButton}>
              <Text style={styles.playIcon}>▶</Text>
            </View>
            <View style={styles.videoDuration}>
              <Text style={styles.durationText}>{item.videos[0].duration}</Text>
            </View>
            <View style={styles.muteButton}>
              <Text style={styles.muteIcon}>🔇</Text>
            </View>
          </View>
        </View>
      </View>
    );
  }

  if (item.images && item.images.length > 0) {
    const imageCount = item.images.length;
    const { width, height } = getOptimalImageSize(imageCount);

    if (imageCount === 1) {
      return (
        <View style={styles.singleImageContainer}>
          <View style={[styles.singleImage, { width, height }]}>
            <Text style={styles.postImageText}>📸</Text>
          </View>
        </View>
      );
    } else if (imageCount === 2) {
      return (
        <View style={styles.doubleImageContainer}>
          {item.images.map((_, index) => (
            <View key={index} style={[styles.doubleImage, { width, height }]}>
              <Text style={styles.postImageText}>📸</Text>
            </View>
          ))}
        </View>
      );
    } else if (imageCount === 3) {
      return (
        <View style={styles.tripleImageContainer}>
          {item.images.map((_, index) => (
            <View key={index} style={[styles.tripleImage, { width, height }]}>
              <Text style={styles.postImageText}>📸</Text>
            </View>
          ))}
        </View>
      );
    }
  }

  return null;
};

const { width: screenWidth } = Dimensions.get('window');

const CommunityScreen: React.FC<CommunityScreenProps> = ({ onPageChange }) => {
  const [currentPage, setCurrentPage] = useState<'square' | 'page3'>('square');
  const [activeTab, setActiveTab] = useState<TabType>('discover');
  const [articles, setArticles] = useState<Article[]>([]);
  const [followingArticles, setFollowingArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [showFabMenu, setShowFabMenu] = useState(false);
  const [fabVisible, setFabVisible] = useState(true);
  const fabOpacity = useState(new Animated.Value(1))[0];

  // 生成模拟文章数据
  const generateMockArticles = useCallback((startIndex: number, count: number, isFollowing: boolean = false): Article[] => {
    const mockAuthors = [
      { id: '1', name: 'NBA', avatar: '../../assets/images/Group 1000006671.png' },
      { id: '2', name: '交易员XI', avatar: '../../assets/images/Group 1000006677.png' },
      { id: '3', name: '科技前沿', avatar: '../../assets/images/Group 1000006671.png' },
      { id: '4', name: '投资达人', avatar: '../../assets/images/Group 1000006677.png' },
      { id: '5', name: '区块链观察', avatar: '../../assets/images/Group 1000006671.png' }
    ];

    const mockContents = [
      '微策略将出售 17.5 亿美元可转换票据以购买更多比特币，按照当前的币价.17.5亿美元可以购买19230枚BTC，足够将比特币的价格拉到10万以上',
      '今日市场分析：加密货币整体呈现上涨趋势，比特币突破关键阻力位',
      '人工智能技术在金融领域的应用越来越广泛，未来将改变整个行业格局',
      '最新研究显示，DeFi协议的总锁仓价值再创新高，达到1000亿美元',
      'Web3.0时代即将到来，去中心化应用将成为主流'
    ];

    return Array.from({ length: count }, (_, index) => {
      const actualIndex = startIndex + index;
      const author = mockAuthors[actualIndex % mockAuthors.length];
      const content = mockContents[actualIndex % mockContents.length];

      return {
        id: `article_${actualIndex}`,
        author,
        content,
        images: Math.random() > 0.5 ? ['placeholder'] : undefined,
        timestamp: actualIndex < 2 ? (actualIndex === 0 ? '1小时前' : '3月7日') : `${Math.floor(Math.random() * 24)}小时前`,
        interactions: {
          likes: Math.floor(Math.random() * 100000) + 1000,
          comments: Math.floor(Math.random() * 50000) + 100,
          shares: Math.floor(Math.random() * 1000) + 10,
          bookmarks: Math.floor(Math.random() * 500) + 5,
          isLiked: Math.random() > 0.7,
          isBookmarked: Math.random() > 0.8
        }
      };
    });
  }, []);

  // 初始化数据
  useEffect(() => {
    const initialArticles = generateMockArticles(0, 10);
    const initialFollowingArticles = generateMockArticles(0, 8, true);
    setArticles(initialArticles);
    setFollowingArticles(initialFollowingArticles);
  }, [generateMockArticles]);

  const handleHomeIconPress = () => {
    const newPage = currentPage === 'square' ? 'page3' : 'square';
    setCurrentPage(newPage);
    onPageChange?.(newPage);
  };

  const handleSearchPress = () => {
    let pageType: 'discover' | 'following' | 'square';
    if (currentPage === 'square') {
      pageType = activeTab; // 'discover' or 'following'
    } else {
      pageType = 'square'; // page3 corresponds to square
    }
    router.push(`/search?pageType=${pageType}`);
  };

  // 标签页切换
  const handleTabPress = (tab: TabType) => {
    setActiveTab(tab);
  };

  // 下拉刷新
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setPage(1);

    // 模拟网络请求
    setTimeout(() => {
      const newArticles = generateMockArticles(0, 10, activeTab === 'following');
      if (activeTab === 'discover') {
        setArticles(newArticles);
      } else {
        setFollowingArticles(newArticles);
      }
      setHasMore(true);
      setRefreshing(false);
    }, 1000);
  }, [activeTab, generateMockArticles]);

  // 加载更多
  const loadMore = useCallback(() => {
    if (loading || !hasMore) return;

    setLoading(true);
    const currentArticles = activeTab === 'discover' ? articles : followingArticles;

    // 模拟网络请求
    setTimeout(() => {
      const newArticles = generateMockArticles(currentArticles.length, 5, activeTab === 'following');

      if (activeTab === 'discover') {
        setArticles(prev => [...prev, ...newArticles]);
      } else {
        setFollowingArticles(prev => [...prev, ...newArticles]);
      }

      // 模拟没有更多数据
      if (currentArticles.length >= 30) {
        setHasMore(false);
      }

      setLoading(false);
    }, 1000);
  }, [loading, hasMore, activeTab, articles, followingArticles, generateMockArticles]);

  // 交互按钮处理
  const handleLike = useCallback((articleId: string) => {
    const updateArticles = (prevArticles: Article[]) =>
      prevArticles.map(article =>
        article.id === articleId
          ? {
            ...article,
            interactions: {
              ...article.interactions,
              isLiked: !article.interactions.isLiked,
              likes: article.interactions.isLiked
                ? article.interactions.likes - 1
                : article.interactions.likes + 1
            }
          }
          : article
      );

    if (activeTab === 'discover') {
      setArticles(updateArticles);
    } else {
      setFollowingArticles(updateArticles);
    }
  }, [activeTab]);

  const handleBookmark = useCallback((articleId: string) => {
    const updateArticles = (prevArticles: Article[]) =>
      prevArticles.map(article =>
        article.id === articleId
          ? {
            ...article,
            interactions: {
              ...article.interactions,
              isBookmarked: !article.interactions.isBookmarked,
              bookmarks: article.interactions.isBookmarked
                ? article.interactions.bookmarks - 1
                : article.interactions.bookmarks + 1
            }
          }
          : article
      );

    if (activeTab === 'discover') {
      setArticles(updateArticles);
    } else {
      setFollowingArticles(updateArticles);
    }
  }, [activeTab]);

  // 渲染文章项
  const renderArticleItem = ({ item }: { item: Article }) => (
    <View style={styles.postContainer}>
      <View style={styles.postHeader}>
        <Image
          source={require('../../assets/images/Group 1000006671.png')}
          style={styles.avatar}
        />
        <View style={styles.postInfo}>
          <View style={styles.userInfo}>
            <Text style={styles.username}>{item.author.name}</Text>
            <Text style={styles.timeStamp}>{item.timestamp}</Text>
          </View>
          <TouchableOpacity style={styles.moreButton}>
            <View style={styles.moreIcon}>
              <View style={styles.dot} />
              <View style={styles.dot} />
              <View style={styles.dot} />
            </View>
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.postText}>{item.content}</Text>

      {renderMediaContent(item)}

      <View style={styles.actionBar}>
        <TouchableOpacity
          style={styles.actionItem}
          onPress={() => handleLike(item.id)}
        >
          <Image
            source={require('../../assets/images/Community_icon_04.png')}
            style={[styles.actionIcon, item.interactions.isLiked && styles.activeActionIcon]}
          />
          <Text style={[styles.actionText, item.interactions.isLiked && styles.activeActionText]}>
            {item.interactions.likes > 10000
              ? `${(item.interactions.likes / 10000).toFixed(1)}万`
              : item.interactions.likes}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionItem}>
          <Image source={require('../../assets/images/Community_icon_05.png')} style={styles.actionIcon} />
          <Text style={styles.actionText}>
            {item.interactions.comments > 10000
              ? `${(item.interactions.comments / 10000).toFixed(1)}万`
              : item.interactions.comments}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionItem}>
          <Image source={require('../../assets/images/Community_icon_06.png')} style={styles.actionIcon} />
          <Text style={styles.actionText}>{item.interactions.shares}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionItem}
          onPress={() => handleBookmark(item.id)}
        >
          <Image
            source={require('../../assets/images/Community_icon_07.png')}
            style={[styles.actionIcon, item.interactions.isBookmarked && styles.activeActionIcon]}
          />
          <Text style={[styles.actionText, item.interactions.isBookmarked && styles.activeActionText]}>
            {item.interactions.bookmarks}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  // 渲染列表头部
  const renderListHeader = () => (
    <>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleHomeIconPress}>
          <Image source={require('../../assets/images/Community_icon_03.png')} style={styles.homeIcon} />
        </TouchableOpacity>
        <View style={styles.tabContainer}>
          <TouchableOpacity onPress={() => handleTabPress('discover')}>
            <Text style={activeTab === 'discover' ? styles.tabActive : styles.tabInactive}>发现</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleTabPress('following')}>
            <Text style={activeTab === 'following' ? styles.tabActive : styles.tabInactive}>关注</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.headerIcons}>
          <TouchableOpacity onPress={handleSearchPress}>
            <Image source={require('../../assets/images/Community_icon_02.png')} style={styles.headerIcon} />
          </TouchableOpacity>
          <Image source={require('../../assets/images/Community_icon_01.png')} style={styles.headerIcon} />
        </View>
      </View>
    </>
  );

  // 渲染加载更多
  const renderFooter = () => {
    if (!loading) return null;
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color="#21c161" />
        <Text style={styles.loadingText}>加载中...</Text>
      </View>
    );
  };

  // 渲染空状态
  const renderEmptyComponent = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyText}>
        {activeTab === 'following' ? '暂无关注的内容' : '暂无发现内容'}
      </Text>
    </View>
  );

  const handleContentPress = () => {
    if (!fabVisible) {
      setFabVisible(true);
      Animated.timing(fabOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  };

  const renderSquarePage = () => {
    const currentArticles = activeTab === 'discover' ? articles : followingArticles;

    return (
      <View style={styles.container}>
        <TouchableOpacity
          style={styles.contentWrapper}
          onPress={handleContentPress}
          activeOpacity={1}
        >
          <FlatList
            data={currentArticles}
            renderItem={renderArticleItem}
            keyExtractor={(item) => item.id}
            ListHeaderComponent={renderListHeader}
            ListFooterComponent={renderFooter}
            ListEmptyComponent={renderEmptyComponent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#21c161']}
                tintColor="#21c161"
              />
            }
            onEndReached={loadMore}
            onEndReachedThreshold={0.1}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
          />
        </TouchableOpacity>


        {/* Floating Action Button Menu */}
        {showFabMenu && (
          <View style={styles.fabMenuContainer}>
            <View style={styles.fabMenuItemRow}>
              <Text style={styles.fabMenuLabel}>直播</Text>
              <TouchableOpacity style={styles.fabMenuItem} onPress={() => {
                setShowFabMenu(false);
                setFabVisible(true);
                Animated.timing(fabOpacity, {
                  toValue: 1,
                  duration: 200,
                  useNativeDriver: true,
                }).start();
              }}>
                <Image source={require('../../assets/images/Group 1000006678.png')} style={styles.fabMenuIcon} />
              </TouchableOpacity>
            </View>
            <View style={styles.fabMenuItemRow}>
              <Text style={styles.fabMenuLabel}>会议</Text>
              <TouchableOpacity style={styles.fabMenuItem} onPress={() => {
                setShowFabMenu(false);
                setFabVisible(true);
                Animated.timing(fabOpacity, {
                  toValue: 1,
                  duration: 200,
                  useNativeDriver: true,
                }).start();
              }}>
                <Image source={require('../../assets/images/Group 1000006677.png')} style={styles.fabMenuIcon} />
              </TouchableOpacity>
            </View>
            <View style={styles.fabMenuItemRow}>
              <Text style={styles.fabMenuLabel}>发布</Text>
              <TouchableOpacity style={styles.fabMenuItem} onPress={() => {
                setShowFabMenu(false);
                setFabVisible(true);
                Animated.timing(fabOpacity, {
                  toValue: 1,
                  duration: 200,
                  useNativeDriver: true,
                }).start();
                router.push('/create-post');
              }}>
                <Image source={require('../../assets/images/Group 1000006671.png')} style={styles.fabMenuIcon} />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Floating Action Button */}
        {fabVisible && (
          <Animated.View style={[styles.fab, { opacity: fabOpacity }]}>
            <TouchableOpacity
              style={styles.fabButton}
              onPress={() => {
                setShowFabMenu(!showFabMenu);
                setFabVisible(false);
                Animated.timing(fabOpacity, {
                  toValue: 0,
                  duration: 200,
                  useNativeDriver: true,
                }).start();
              }}
            >
              <Image source={require('../../assets/images/Group 1000006671.png')} style={styles.fabIcon} />
            </TouchableOpacity>
          </Animated.View>
        )}

        {/* Overlay to close menu when clicking outside */}
        {showFabMenu && (
          <TouchableOpacity
            style={styles.fabMenuOverlay}
            onPress={() => {
              setShowFabMenu(false);
              setFabVisible(true);
              Animated.timing(fabOpacity, {
                toValue: 1,
                duration: 200,
                useNativeDriver: true,
              }).start();
            }}
            activeOpacity={1}
          />
        )}


      </View>
    );
  };

  const renderPage3 = () => (
    <View style={styles.page3Container}>
      {/* Rectangle 5227 */}
      <View style={styles.rectangle5227} />

      {/* Group 1000006679 */}
      <View style={styles.group1000006679}>
        <View style={styles.actionGroup}>
          <Text>直播</Text>
          <View style={styles.actionButton}>
            <Image source={require('../../assets/images/Community_icon_03.png')} style={styles.actionIcon} />
          </View>
        </View>
        <TouchableOpacity style={styles.actionGroup} onPress={() => router.push('/(tabs)/community')}>
          <Text>会议</Text>
          <View style={styles.actionButton}>
            <Image source={require('../../assets/images/Community_icon_04.png')} style={styles.actionIcon} />
          </View>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionGroup} onPress={() => router.push('/create-post')}>
          <Text>发帖</Text>
          <View style={styles.postButton}>
            <Image source={require('../../assets/images/Community_icon_05.png')} style={styles.postIcon} />
          </View>
        </TouchableOpacity>
      </View>

      {/* Back Button */}
      <TouchableOpacity style={styles.backButton} onPress={handleHomeIconPress}>
        <Text style={styles.backButtonText}>返回广场</Text>
      </TouchableOpacity>
    </View>
  );

  return currentPage === 'square' ? renderSquarePage() : renderPage3();
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 35,
    paddingBottom: 16,
    backgroundColor: '#ffffff',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  homeIcon: {
    width: 28,
    height: 28,
    padding: 4,
  },
  tabContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
    paddingHorizontal: 4,
  },
  tabInactive: {
    fontSize: 16,
    fontWeight: '500',
    color: '#7a8080',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: 'transparent',
  },
  tabActive: {
    fontSize: 16,
    fontWeight: '700',
    color: '#21c161',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#f0f9f4',
  },
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIcon: {
    width: 28,
    height: 28,
    marginLeft: 12,
    padding: 4,
  },
  content: {
    paddingHorizontal: 14,
  },
  postContainer: {
    marginBottom: 16,
    paddingVertical: 12,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  avatar: {
    width: 35,
    height: 35,
    borderRadius: 6,
    marginRight: 7,
    marginLeft: 14,
  },
  avatarPlaceholder: {
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#666666',
  },
  postInfo: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  userInfo: {
    flex: 1,
  },
  username: {
    fontSize: 14,
    fontWeight: '500',
    color: '#0a130f',
    marginBottom: 5,
  },
  timeStamp: {
    fontSize: 11,
    color: '#7a8080',
  },
  moreButton: {
    padding: 6,
    marginRight: 30,
  },
  moreIcon: {
    flexDirection: 'column',
    alignItems: 'center',
    transform: [{ rotate: '90deg' }],
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#7a8080',
    marginVertical: 1,
  },
  postText: {
    fontSize: 14,
    lineHeight: 22,
    color: '#0a130f',
    marginBottom: 12,
    marginLeft: 42,
    marginRight: 20,
  },
  postImage: {
    width: '85%',
    aspectRatio: 0.74,
    borderRadius: 16,
    marginLeft: 42,
    marginRight: 14,
    marginBottom: 12,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  postImage2: {
    width: '85%',
    aspectRatio: 1.31,
    borderRadius: 16,
    marginLeft: 42,
    marginRight: 14,
    marginBottom: 12,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  postImagePlaceholder: {
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e9ecef',
    borderStyle: 'dashed',
    borderRadius: 16,
  },
  postImageText: {
    fontSize: 24,
    color: '#999999',
  },

  // 新的媒体内容样式
  singleImageContainer: {
    marginLeft: 42,
    marginRight: 14,
    marginBottom: 12,
  },
  singleImage: {
    borderRadius: 10,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ededed',
  },

  doubleImageContainer: {
    flexDirection: 'row',
    marginLeft: 42,
    marginRight: 14,
    marginBottom: 12,
    justifyContent: 'space-between',
    width: 303,
  },
  doubleImage: {
    borderRadius: 10,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ededed',
  },

  tripleImageContainer: {
    flexDirection: 'row',
    marginLeft: 42,
    marginRight: 14,
    marginBottom: 12,
    justifyContent: 'space-between',
    width: 303,
  },
  tripleImage: {
    borderRadius: 10,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ededed',
  },

  // 视频相关样式
  videoContainer: {
    marginLeft: 42,
    marginRight: 14,
    marginBottom: 12,
  },
  videoWrapper: {
    position: 'relative',
    width: 303,
    height: 166,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#ededed',
  },
  videoThumbnail: {
    width: '100%',
    height: '100%',
    backgroundColor: '#f8f9fa',
  },
  videoOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  playIcon: {
    fontSize: 16,
    color: '#333333',
    marginLeft: 2,
  },
  videoDuration: {
    position: 'absolute',
    bottom: 10,
    left: 6,
    backgroundColor: 'rgba(4, 4, 4, 0.5)',
    borderRadius: 2,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  durationText: {
    fontSize: 12,
    color: '#ffffff',
  },
  muteButton: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    width: 21,
    height: 21,
    justifyContent: 'center',
    alignItems: 'center',
  },
  muteIcon: {
    fontSize: 16,
    color: '#ffffff',
  },
  actionBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginLeft: 42,
    marginRight: 20,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    minWidth: 60,
    justifyContent: 'center',
  },
  actionIcon: {
    width: 20,
    height: 20,
    marginRight: 6,
  },
  activeActionIcon: {
    tintColor: '#21c161',
  },
  actionText: {
    fontSize: 11,
    color: '#7a8080',
  },
  activeActionText: {
    color: '#21c161',
  },
  separator: {
    height: 1,
    backgroundColor: '#f1f3f4',
    marginLeft: 42,
    marginRight: 20,
    marginVertical: 12,
  },
  fab: {
    position: 'absolute',
    bottom: 40,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  fabButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabIcon: {
    width: 56,
    height: 56,
  },
  fabMenuContainer: {
    position: 'absolute',
    bottom: 40,
    right: 24,
    alignItems: 'flex-end',
    zIndex: 999,
  },
  fabMenuItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  fabMenuLabel: {
    fontSize: 14,
    color: '#333333',
    fontWeight: '600',
    marginRight: 12,



    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  fabMenuItem: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabMenuIcon: {
    width: 58,
    height: 58,
  },
  fabMenuOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(128, 128, 128, 0.4)',
    zIndex: 998,
  },
  fabText: {
    fontSize: 20,
    color: '#ffffff',
    fontWeight: 'bold',
  },
  statusText: {
    fontSize: 12,
    marginLeft: 2,
  },
  headerIconText: {
    fontSize: 16,
    marginLeft: 8,
  },
  actionIconText: {
    fontSize: 14,
    marginRight: 4,
  },

  loadingContainer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: '#7a8080',
    marginTop: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: '#7a8080',
    textAlign: 'center',
  },
  contentWrapper: {
    flex: 1,
  },

  // Page 3 styles
  page3Container: {
    flex: 1,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  rectangle5227: {
    width: 376,
    height: 812,
    backgroundColor: '#ffffffd1',
    position: 'absolute',
    top: 0,
    left: 0,
  },
  group1000006679: {
    width: 93,
    height: 149,
    alignItems: 'flex-start',
  },
  actionGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 14,
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.26,
    shadowRadius: 8,
    elevation: 8,
  },
  postButton: {
    width: 46,
    height: 46,
    borderRadius: 28,
    backgroundColor: '#21c161',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 4,
    elevation: 4,
  },
  postIcon: {
    width: 15,
    height: 15,
  },
  postIconText: {
    fontSize: 16,
    color: '#ffffff',
  },
  backButton: {
    position: 'absolute',
    bottom: 50,
    backgroundColor: '#21c161',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  backButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '500',
  },
});

export default CommunityScreen;