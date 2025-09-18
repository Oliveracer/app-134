import { Router, Request, Response } from 'express';
import multer from 'multer';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// 接口类型定义
interface SearchQuery {
  q: string; // 搜索关键词
  type?: 'article' | 'user' | 'all'; // 搜索类型
  pageType?: 'discover' | 'following' | 'square'; // 页面类型
  page?: number; // 页码
  limit?: number; // 每页数量
  sortBy?: 'relevance' | 'time' | 'popularity'; // 排序方式
  timeRange?: 'day' | 'week' | 'month' | 'all'; // 时间范围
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
  pageType: 'discover' | 'following' | 'square';
}

interface User {
  id: string;
  name: string;
  avatar: string;
  bio?: string;
  followers: number;
  following: number;
  isFollowed: boolean;
}

interface SearchResult {
  articles: Article[];
  users: User[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

// 模拟数据存储
let mockArticles: Article[] = [];
let mockUsers: User[] = [];
let searchHistory: string[] = [];
let hotSearchTerms: string[] = [
  '比特币',
  '以太坊',
  'DeFi',
  'NFT',
  'Web3',
  '区块链',
  '加密货币',
  '投资策略',
  '市场分析',
  '技术分析'
];

// 初始化模拟数据
const initMockData = () => {
  const mockAuthors = [
    { id: '1', name: 'NBA', avatar: '../../assets/images/Group 1000006671.png' },
    { id: '2', name: '交易员XI', avatar: '../../assets/images/Group 1000006677.png' },
    { id: '3', name: '科技前沿', avatar: '../../assets/images/Group 1000006671.png' },
    { id: '4', name: '投资达人', avatar: '../../assets/images/Group 1000006677.png' },
    { id: '5', name: '区块链观察', avatar: '../../assets/images/Group 1000006671.png' },
    { id: '6', name: 'DeFi专家', avatar: '../../assets/images/Group 1000006671.png' },
    { id: '7', name: 'NFT收藏家', avatar: '../../assets/images/Group 1000006677.png' },
    { id: '8', name: 'Web3开发者', avatar: '../../assets/images/Group 1000006671.png' }
  ];

  const contentTemplates = {
    discover: [
      '微策略将出售 17.5 亿美元可转换票据以购买更多比特币，按照当前的币价.17.5亿美元可以购买19230枚BTC，足够将比特币的价格拉到10万以上',
      '今日市场分析：加密货币整体呈现上涨趋势，比特币突破关键阻力位',
      '人工智能技术在金融领域的应用越来越广泛，未来将改变整个行业格局',
      '最新研究显示，DeFi协议的总锁仓价值再创新高，达到1000亿美元',
      'Web3.0时代即将到来，去中心化应用将成为主流',
      '以太坊2.0升级进展顺利，质押数量持续增长',
      'NFT市场回暖，数字艺术品交易量大幅上升',
      '央行数字货币CBDC在全球范围内加速推进'
    ],
    following: [
      '关注的用户分享：今天的交易策略分析',
      '朋友圈动态：最新的投资心得体会',
      '关注博主更新：区块链技术深度解析',
      '好友分享：DeFi挖矿收益优化方案',
      '关注用户：加密货币市场趋势预测',
      '朋友动态：NFT投资经验分享',
      '关注博主：Web3项目评测报告'
    ],
    square: [
      '广场热议：比特币价格走势分析',
      '社区讨论：以太坊生态发展现状',
      '用户分享：加密投资入门指南',
      '热门话题：DeFi协议安全性探讨',
      '广场动态：NFT艺术品收藏心得',
      '社区观点：Web3未来发展方向',
      '用户讨论：区块链技术应用场景'
    ]
  };

  // 生成文章数据
  Object.entries(contentTemplates).forEach(([pageType, contents]) => {
    contents.forEach((content, index) => {
      const author = mockAuthors[index % mockAuthors.length];
      mockArticles.push({
        id: `${pageType}_article_${index}`,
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
        },
        pageType: pageType as 'discover' | 'following' | 'square'
      });
    });
  });

  // 生成用户数据
  mockAuthors.forEach((author, index) => {
    mockUsers.push({
      id: author.id,
      name: author.name,
      avatar: author.avatar,
      bio: `${author.name}的个人简介，专注于加密货币和区块链技术分析`,
      followers: Math.floor(Math.random() * 100000) + 1000,
      following: Math.floor(Math.random() * 1000) + 100,
      isFollowed: Math.random() > 0.5
    });
  });
};

// 初始化数据
initMockData();

// 搜索文章接口
router.get('/articles', (req: Request, res: Response) => {
  try {
    const {
      q = '',
      pageType,
      page = 1,
      limit = 10,
      sortBy = 'relevance',
      timeRange = 'all'
    } = req.query as any;

    let filteredArticles = mockArticles;

    // 按页面类型过滤
    if (pageType && ['discover', 'following', 'square'].includes(pageType)) {
      filteredArticles = filteredArticles.filter(article => article.pageType === pageType);
    }

    // 按关键词搜索
    if (q.trim()) {
      const query = q.toLowerCase();
      filteredArticles = filteredArticles.filter(article => 
        article.content.toLowerCase().includes(query) ||
        article.author.name.toLowerCase().includes(query)
      );
      
      // 记录搜索历史
      if (!searchHistory.includes(q)) {
        searchHistory.unshift(q);
        searchHistory = searchHistory.slice(0, 20); // 保留最近20条
      }
    }

    // 排序
    switch (sortBy) {
      case 'time':
        // 按时间排序（这里简化处理）
        filteredArticles.sort((a, b) => b.id.localeCompare(a.id));
        break;
      case 'popularity':
        // 按热度排序
        filteredArticles.sort((a, b) => b.interactions.likes - a.interactions.likes);
        break;
      case 'relevance':
      default:
        // 按相关性排序（这里简化处理）
        break;
    }

    // 分页
    const pageNum = parseInt(page as string) || 1;
    const limitNum = parseInt(limit as string) || 10;
    const startIndex = (pageNum - 1) * limitNum;
    const endIndex = startIndex + limitNum;
    const paginatedArticles = filteredArticles.slice(startIndex, endIndex);

    res.json({
      success: true,
      data: {
        articles: paginatedArticles,
        total: filteredArticles.length,
        page: pageNum,
        limit: limitNum,
        hasMore: endIndex < filteredArticles.length
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '搜索文章失败',
      error: error instanceof Error ? error.message : '未知错误'
    });
  }
});

// 搜索用户接口
router.get('/users', (req: Request, res: Response) => {
  try {
    const {
      q = '',
      page = 1,
      limit = 10,
      sortBy = 'relevance'
    } = req.query as any;

    let filteredUsers = mockUsers;

    // 按关键词搜索
    if (q.trim()) {
      const query = q.toLowerCase();
      filteredUsers = filteredUsers.filter(user => 
        user.name.toLowerCase().includes(query) ||
        (user.bio && user.bio.toLowerCase().includes(query))
      );
    }

    // 排序
    switch (sortBy) {
      case 'followers':
        filteredUsers.sort((a, b) => b.followers - a.followers);
        break;
      case 'relevance':
      default:
        // 按相关性排序（这里简化处理）
        break;
    }

    // 分页
    const pageNum = parseInt(page as string) || 1;
    const limitNum = parseInt(limit as string) || 10;
    const startIndex = (pageNum - 1) * limitNum;
    const endIndex = startIndex + limitNum;
    const paginatedUsers = filteredUsers.slice(startIndex, endIndex);

    res.json({
      success: true,
      data: {
        users: paginatedUsers,
        total: filteredUsers.length,
        page: pageNum,
        limit: limitNum,
        hasMore: endIndex < filteredUsers.length
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '搜索用户失败',
      error: error instanceof Error ? error.message : '未知错误'
    });
  }
});

// 综合搜索接口
router.get('/all', (req: Request, res: Response) => {
  try {
    const {
      q = '',
      pageType,
      page = 1,
      limit = 10,
      sortBy = 'relevance'
    } = req.query as any;

    // 搜索文章
    let filteredArticles = mockArticles;
    if (pageType && ['discover', 'following', 'square'].includes(pageType)) {
      filteredArticles = filteredArticles.filter(article => article.pageType === pageType);
    }
    if (q.trim()) {
      const query = q.toLowerCase();
      filteredArticles = filteredArticles.filter(article => 
        article.content.toLowerCase().includes(query) ||
        article.author.name.toLowerCase().includes(query)
      );
    }

    // 搜索用户
    let filteredUsers = mockUsers;
    if (q.trim()) {
      const query = q.toLowerCase();
      filteredUsers = filteredUsers.filter(user => 
        user.name.toLowerCase().includes(query) ||
        (user.bio && user.bio.toLowerCase().includes(query))
      );
    }

    // 分页处理
    const pageNum = parseInt(page as string) || 1;
    const limitNum = parseInt(limit as string) || 10;
    const articleLimit = Math.ceil(limitNum * 0.8); // 80%给文章
    const userLimit = limitNum - articleLimit; // 20%给用户

    const startIndex = (pageNum - 1) * limitNum;
    const paginatedArticles = filteredArticles.slice(0, articleLimit);
    const paginatedUsers = filteredUsers.slice(0, userLimit);

    res.json({
      success: true,
      data: {
        articles: paginatedArticles,
        users: paginatedUsers,
        total: filteredArticles.length + filteredUsers.length,
        page: pageNum,
        limit: limitNum,
        hasMore: (filteredArticles.length > articleLimit) || (filteredUsers.length > userLimit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '综合搜索失败',
      error: error instanceof Error ? error.message : '未知错误'
    });
  }
});

// 获取热门搜索词接口
router.get('/hot-terms', (req: Request, res: Response) => {
  try {
    const { limit = 10 } = req.query as any;
    const limitNum = parseInt(limit as string) || 10;
    
    res.json({
      success: true,
      data: {
        hotTerms: hotSearchTerms.slice(0, limitNum)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取热门搜索词失败',
      error: error instanceof Error ? error.message : '未知错误'
    });
  }
});

// 获取搜索历史接口
router.get('/history', (req: Request, res: Response) => {
  try {
    const { limit = 20 } = req.query as any;
    const limitNum = parseInt(limit as string) || 20;
    
    res.json({
      success: true,
      data: {
        history: searchHistory.slice(0, limitNum)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取搜索历史失败',
      error: error instanceof Error ? error.message : '未知错误'
    });
  }
});

// 清空搜索历史接口
router.delete('/history', (req: Request, res: Response) => {
  try {
    searchHistory = [];
    
    res.json({
      success: true,
      message: '搜索历史已清空'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '清空搜索历史失败',
      error: error instanceof Error ? error.message : '未知错误'
    });
  }
});

// 删除单条搜索历史接口
router.delete('/history/:term', (req: Request, res: Response) => {
  try {
    const { term } = req.params;
    const index = searchHistory.indexOf(term);
    
    if (index > -1) {
      searchHistory.splice(index, 1);
      res.json({
        success: true,
        message: '搜索历史已删除'
      });
    } else {
      res.status(404).json({
        success: false,
        message: '搜索历史不存在'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '删除搜索历史失败',
      error: error instanceof Error ? error.message : '未知错误'
    });
  }
});

// 搜索建议接口
router.get('/suggestions', (req: Request, res: Response) => {
  try {
    const { q = '', limit = 5 } = req.query as any;
    const limitNum = parseInt(limit as string) || 5;
    
    if (!q.trim()) {
      return res.json({
        success: true,
        data: {
          suggestions: []
        }
      });
    }

    const query = q.toLowerCase();
    
    // 从热门搜索词中匹配
    const matchedTerms = hotSearchTerms.filter(term => 
      term.toLowerCase().includes(query)
    );
    
    // 从搜索历史中匹配
    const matchedHistory = searchHistory.filter(term => 
      term.toLowerCase().includes(query)
    );
    
    // 合并并去重
    const suggestions = [...new Set([...matchedHistory, ...matchedTerms])]
      .slice(0, limitNum);
    
    res.json({
      success: true,
      data: {
        suggestions
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取搜索建议失败',
      error: error instanceof Error ? error.message : '未知错误'
    });
  }
});

export default router;