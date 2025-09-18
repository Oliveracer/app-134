import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, SafeAreaView, Image } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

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

type PageType = 'discover' | 'following' | 'square';

const SearchScreen: React.FC = () => {
  const { pageType } = useLocalSearchParams<{ pageType: PageType }>();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Article[]>([]);
  const [allArticles, setAllArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(false);

  // 生成模拟文章数据
  const generateMockArticles = useCallback((type: PageType): Article[] => {
    const mockAuthors = [
      { id: '1', name: 'NBA', avatar: '../../assets/images/Group 1000006671.png' },
      { id: '2', name: '交易员XI', avatar: '../../assets/images/Group 1000006677.png' },
      { id: '3', name: '科技前沿', avatar: '../../assets/images/Group 1000006671.png' },
      { id: '4', name: '投资达人', avatar: '../../assets/images/Group 1000006677.png' },
      { id: '5', name: '区块链观察', avatar: '../../assets/images/Group 1000006671.png' }
    ];

    let mockContents: string[] = [];
    
    if (type === 'discover') {
      mockContents = [
        '微策略将出售 17.5 亿美元可转换票据以购买更多比特币，按照当前的币价.17.5亿美元可以购买19230枚BTC，足够将比特币的价格拉到10万以上',
        '今日市场分析：加密货币整体呈现上涨趋势，比特币突破关键阻力位',
        '人工智能技术在金融领域的应用越来越广泛，未来将改变整个行业格局',
        '最新研究显示，DeFi协议的总锁仓价值再创新高，达到1000亿美元',
        'Web3.0时代即将到来，去中心化应用将成为主流',
        '以太坊2.0升级进展顺利，质押数量持续增长',
        'NFT市场回暖，数字艺术品交易量大幅上升',
        '央行数字货币CBDC在全球范围内加速推进'
      ];
    } else if (type === 'following') {
      mockContents = [
        '关注的用户分享：今天的交易策略分析',
        '朋友圈动态：最新的投资心得体会',
        '关注博主更新：区块链技术深度解析',
        '好友分享：DeFi挖矿收益优化方案',
        '关注用户：加密货币市场趋势预测',
        '朋友动态：NFT投资经验分享',
        '关注博主：Web3项目评测报告'
      ];
    } else { // square
      mockContents = [
        '广场热议：比特币价格走势分析',
        '社区讨论：以太坊生态发展现状',
        '用户分享：加密投资入门指南',
        '热门话题：DeFi协议安全性探讨',
        '广场动态：NFT艺术品收藏心得',
        '社区观点：Web3未来发展方向',
        '用户讨论：区块链技术应用场景'
      ];
    }

    return Array.from({ length: mockContents.length }, (_, index) => {
      const author = mockAuthors[index % mockAuthors.length];
      const content = mockContents[index];
      
      return {
        id: `${type}_article_${index}`,
        author,
        content,
        images: Math.random() > 0.5 ? ['placeholder'] : undefined,
        timestamp: `${Math.floor(Math.random() * 24)}小时前`,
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
    if (pageType) {
      const articles = generateMockArticles(pageType);
      setAllArticles(articles);
      setSearchResults(articles); // 初始显示所有文章
    }
  }, [pageType, generateMockArticles]);

  // 搜索功能
  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
    
    if (!query.trim()) {
      setSearchResults(allArticles);
      return;
    }

    const filtered = allArticles.filter(article => 
      article.content.toLowerCase().includes(query.toLowerCase()) ||
      article.author.name.toLowerCase().includes(query.toLowerCase())
    );
    
    setSearchResults(filtered);
  }, [allArticles]);

  // 渲染媒体内容
  const renderMediaContent = (item: Article): JSX.Element | null => {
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
            </View>
          </View>
        </View>
      );
    }
    
    if (item.images && item.images.length > 0) {
      return (
        <View style={styles.singleImageContainer}>
          <View style={styles.singleImage}>
            <Text style={styles.postImageText}>📸</Text>
          </View>
        </View>
      );
    }
    
    return null;
  };

  // 渲染文章项
  const renderArticleItem = ({ item }: { item: Article }) => (
    <View style={styles.postContainer}>
      <View style={styles.postHeader}>
        <Image 
          source={require('../assets/images/Group 1000006671.png')} 
          style={styles.avatar} 
        />
        <View style={styles.postInfo}>
          <View style={styles.userInfo}>
            <Text style={styles.username}>{item.author.name}</Text>
            <Text style={styles.timeStamp}>{item.timestamp}</Text>
          </View>
        </View>
      </View>
      
      <Text style={styles.postText}>{item.content}</Text>
      
      {renderMediaContent(item)}
      
      <View style={styles.actionBar}>
        <TouchableOpacity style={styles.actionItem}>
          <Image 
            source={require('../assets/images/Community_icon_04.png')} 
            style={[styles.actionIcon, item.interactions.isLiked && styles.activeActionIcon]} 
          />
          <Text style={[styles.actionText, item.interactions.isLiked && styles.activeActionText]}>
            {item.interactions.likes > 10000 
              ? `${(item.interactions.likes / 10000).toFixed(1)}万` 
              : item.interactions.likes}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.actionItem}>
          <Image source={require('../assets/images/Community_icon_05.png')} style={styles.actionIcon} />
          <Text style={styles.actionText}>
            {item.interactions.comments > 10000 
              ? `${(item.interactions.comments / 10000).toFixed(1)}万` 
              : item.interactions.comments}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.actionItem}>
          <Image source={require('../assets/images/Community_icon_06.png')} style={styles.actionIcon} />
          <Text style={styles.actionText}>{item.interactions.shares}</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.actionItem}>
          <Image 
            source={require('../assets/images/Community_icon_07.png')} 
            style={[styles.actionIcon, item.interactions.isBookmarked && styles.activeActionIcon]} 
          />
          <Text style={[styles.actionText, item.interactions.isBookmarked && styles.activeActionText]}>
            {item.interactions.bookmarks}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const getPageTitle = () => {
    switch (pageType) {
      case 'discover':
        return '搜索发现';
      case 'following':
        return '搜索关注';
      case 'square':
        return '搜索广场';
      default:
        return '搜索';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* 搜索头部 */}
      <View style={styles.searchHeader}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        
        <View style={styles.searchInputContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder={`在${getPageTitle()}中搜索...`}
            value={searchQuery}
            onChangeText={handleSearch}
            autoFocus
          />
        </View>
      </View>

      {/* 搜索结果 */}
      <FlatList
        data={searchResults}
        renderItem={renderArticleItem}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              {searchQuery ? '未找到相关内容' : '输入关键词开始搜索'}
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  searchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingTop: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  backButton: {
    marginRight: 12,
  },
  backIcon: {
    fontSize: 24,
    color: '#fff',
  },
  searchInputContainer: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    borderRadius: 20,
    paddingHorizontal: 16,
  },
  searchInput: {
    height: 40,
    color: '#fff',
    fontSize: 16,
  },
  postContainer: {
    backgroundColor: '#000',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  postInfo: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  userInfo: {
    flex: 1,
  },
  username: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  timeStamp: {
    color: '#666',
    fontSize: 12,
    marginTop: 2,
  },
  postText: {
    color: '#fff',
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 12,
  },
  videoContainer: {
    marginBottom: 12,
  },
  videoWrapper: {
    position: 'relative',
    width: 303,
    height: 208,
    borderRadius: 12,
    overflow: 'hidden',
  },
  videoThumbnail: {
    width: '100%',
    height: '100%',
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
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playIcon: {
    color: '#fff',
    fontSize: 20,
  },
  videoDuration: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  durationText: {
    color: '#fff',
    fontSize: 12,
  },
  singleImageContainer: {
    marginBottom: 12,
  },
  singleImage: {
    width: 303,
    height: 208,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  postImageText: {
    fontSize: 40,
  },
  actionBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  actionIcon: {
    width: 20,
    height: 20,
    marginRight: 4,
  },
  activeActionIcon: {
    tintColor: '#ff6b35',
  },
  actionText: {
    color: '#666',
    fontSize: 12,
  },
  activeActionText: {
    color: '#ff6b35',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyText: {
    color: '#666',
    fontSize: 16,
  },
});

export default SearchScreen;