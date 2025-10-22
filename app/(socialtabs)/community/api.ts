/**
 * 社区模块API服务
 * 集成Life Chat API获取社区内容
 */

const LIFE_CHAT_API_BASE = 'https://lifechat.life/api';

// 帖子接口
export interface Post {
  id: string;
  author: {
    id: string;
    name: string;
    username: string;
    avatar: string;
  };
  content: string;
  images?: string[];
  video?: {
    url: string;
    thumbnail: string;
    duration: number;
  };
  createdAt: string;
  stats: {
    likes: number;
    comments: number;
    shares: number;
    bookmarks: number;
  };
  isLiked?: boolean;
  isBookmarked?: boolean;
}

// 评论接口
export interface Comment {
  id: string;
  postId: string;
  author: {
    id: string;
    name: string;
    avatar: string;
    isAuthor?: boolean;
  };
  content: string;
  createdAt: string;
  likes: number;
  isLiked?: boolean;
  replies?: Comment[];
}

// 用户资料接口
export interface UserProfile {
  id: string;
  username: string;
  nickname: string;
  avatar: string;
  coverImage?: string;
  bio: string;
  stats: {
    following: number;
    followers: number;
    likes: number;
  };
  isFollowing?: boolean;
}

// API请求辅助函数
async function fetchAPI<T>(
  endpoint: string,
  options?: RequestInit,
  token?: string
): Promise<T> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options?.headers,
  };

  const response = await fetch(`${LIFE_CHAT_API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `API请求失败: ${response.status}`);
  }

  return response.json();
}

// 格式化数字显示
function formatNumber(num: number): string {
  if (num >= 10000) {
    return `${(num / 10000).toFixed(1)}万`;
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K`;
  }
  return num.toString();
}

// 格式化时间显示
function formatTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return '刚刚';
  if (diffMins < 60) return `${diffMins}分钟前`;
  if (diffHours < 24) return `${diffHours}小时前`;
  if (diffDays < 7) return `${diffDays}天前`;

  return date.toLocaleDateString('zh-CN', {
    month: 'long',
    day: 'numeric',
  });
}

/**
 * 获取帖子列表 - 朋友圈API
 */
export async function fetchPosts(
  token?: string,
  page: number = 1,
  limit: number = 20
): Promise<Post[]> {
  try {
    // 使用Life Chat的朋友圈API
    const response = await fetchAPI<any>(
      `/moment/list?page=${page}&limit=${limit}`,
      { method: 'GET' },
      token
    );

    // 转换API响应格式为前端需要的格式
    const moments = response.moments || response.data || [];

    return moments.map((moment: any) => ({
      id: moment.id || moment._id,
      author: {
        id: moment.userId || moment.user?.id,
        name: moment.user?.nickname || moment.username || 'Unknown',
        username: moment.user?.username || moment.username || 'unknown',
        avatar: moment.user?.avatar || 'https://via.placeholder.com/35',
      },
      content: moment.content || '',
      images: moment.images || [],
      video: moment.video
        ? {
            url: moment.video.url,
            thumbnail: moment.video.thumbnail || moment.images?.[0],
            duration: moment.video.duration || 0,
          }
        : undefined,
      createdAt: moment.createdAt || new Date().toISOString(),
      stats: {
        likes: moment.likes?.length || 0,
        comments: moment.comments?.length || 0,
        shares: moment.shares || 0,
        bookmarks: 0,
      },
      isLiked: moment.isLiked || false,
      isBookmarked: false,
    }));
  } catch (error) {
    console.error('获取帖子列表失败:', error);
    // 返回模拟数据作为降级方案
    return getMockPosts();
  }
}

/**
 * 获取帖子详情
 */
export async function fetchPostDetail(postId: string, token?: string): Promise<Post> {
  try {
    const response = await fetchAPI<any>(`/moment/${postId}`, { method: 'GET' }, token);

    const moment = response.moment || response.data;

    return {
      id: moment.id || moment._id,
      author: {
        id: moment.userId || moment.user?.id,
        name: moment.user?.nickname || 'Unknown',
        username: moment.user?.username || 'unknown',
        avatar: moment.user?.avatar || 'https://via.placeholder.com/40',
      },
      content: moment.content || '',
      images: moment.images || [],
      video: moment.video
        ? {
            url: moment.video.url,
            thumbnail: moment.video.thumbnail,
            duration: moment.video.duration || 0,
          }
        : undefined,
      createdAt: moment.createdAt || new Date().toISOString(),
      stats: {
        likes: moment.likes?.length || 0,
        comments: moment.comments?.length || 0,
        shares: moment.shares || 0,
        bookmarks: 0,
      },
      isLiked: moment.isLiked || false,
      isBookmarked: false,
    };
  } catch (error) {
    console.error('获取帖子详情失败:', error);
    throw error;
  }
}

/**
 * 获取评论列表
 */
export async function fetchComments(postId: string, token?: string): Promise<Comment[]> {
  try {
    const response = await fetchAPI<any>(
      `/moment/${postId}/comments`,
      { method: 'GET' },
      token
    );

    const comments = response.comments || response.data || [];

    return comments.map((comment: any) => ({
      id: comment.id || comment._id,
      postId,
      author: {
        id: comment.userId || comment.user?.id,
        name: comment.user?.nickname || 'Unknown',
        avatar: comment.user?.avatar || 'https://via.placeholder.com/25',
        isAuthor: comment.isAuthor || false,
      },
      content: comment.content || '',
      createdAt: comment.createdAt || new Date().toISOString(),
      likes: comment.likes?.length || 0,
      isLiked: comment.isLiked || false,
      replies: comment.replies || [],
    }));
  } catch (error) {
    console.error('获取评论列表失败:', error);
    return [];
  }
}

/**
 * 发布帖子
 */
export async function createPost(
  content: string,
  images: string[],
  video?: string,
  token?: string
): Promise<Post> {
  try {
    const response = await fetchAPI<any>(
      '/moment/create',
      {
        method: 'POST',
        body: JSON.stringify({
          content,
          images,
          video,
        }),
      },
      token
    );

    return response.moment || response.data;
  } catch (error) {
    console.error('发布帖子失败:', error);
    throw error;
  }
}

/**
 * 点赞帖子
 */
export async function likePost(postId: string, token?: string): Promise<void> {
  try {
    await fetchAPI(`/moment/${postId}/like`, { method: 'POST' }, token);
  } catch (error) {
    console.error('点赞失败:', error);
    throw error;
  }
}

/**
 * 评论帖子
 */
export async function commentPost(
  postId: string,
  content: string,
  token?: string
): Promise<Comment> {
  try {
    const response = await fetchAPI<any>(
      `/moment/${postId}/comment`,
      {
        method: 'POST',
        body: JSON.stringify({ content }),
      },
      token
    );

    return response.comment || response.data;
  } catch (error) {
    console.error('评论失败:', error);
    throw error;
  }
}

/**
 * 获取用户资料
 */
export async function fetchUserProfile(userId: string, token?: string): Promise<UserProfile> {
  try {
    const response = await fetchAPI<any>(`/user/${userId}`, { method: 'GET' }, token);

    const user = response.user || response.data;

    return {
      id: user.id || user._id,
      username: user.username || 'unknown',
      nickname: user.nickname || user.username,
      avatar: user.avatar || 'https://via.placeholder.com/49',
      coverImage: user.coverImage,
      bio: user.bio || '',
      stats: {
        following: user.following?.length || 0,
        followers: user.followers?.length || 0,
        likes: user.totalLikes || 0,
      },
      isFollowing: user.isFollowing || false,
    };
  } catch (error) {
    console.error('获取用户资料失败:', error);
    throw error;
  }
}

// 模拟数据作为降级方案
function getMockPosts(): Post[] {
  return [
    {
      id: 'mock-1',
      author: {
        id: 'user-1',
        name: 'NBA',
        username: 'nba_official',
        avatar: 'https://via.placeholder.com/35',
      },
      content:
        '微策略将出售 17.5 亿美元可转换票据以购买更多比特币，按照当前的币价.17.5亿美元可以购买19230枚BTC，足够将比特币的价格拉到10万以上',
      images: ['https://via.placeholder.com/300x400'],
      createdAt: new Date(Date.now() - 3600000).toISOString(), // 1小时前
      stats: {
        likes: 68000,
        comments: 120000,
        shares: 25,
        bookmarks: 25,
      },
      isLiked: false,
      isBookmarked: false,
    },
    {
      id: 'mock-2',
      author: {
        id: 'user-2',
        name: '交易员XI',
        username: 'trader_xi',
        avatar: 'https://via.placeholder.com/35',
      },
      content: '微策略将出售 17.5 亿美元可转换票据以购买更多比特币，按照当前的币价',
      images: ['https://via.placeholder.com/300x200'],
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(), // 2天前
      stats: {
        likes: 68000,
        comments: 120000,
        shares: 0,
        bookmarks: 0,
      },
      isLiked: false,
      isBookmarked: false,
    },
  ];
}

// 导出工具函数
export { formatNumber, formatTime };
