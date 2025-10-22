import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  ScrollView,
  Text,
  Image,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fetchComments, commentPost, formatNumber, formatTime, type Post, type Comment } from './api';
import { useAppStore } from '@/app/(socialtabs)/store';

// 模拟数据
const MOCK_POST: Post = {
  id: '1',
  author: {
    name: 'NBA',
    avatar: 'https://via.placeholder.com/40',
  },
  time: '下午9:36·2025年10月2日',
  content:
    '微策略将出售 17.5 亿美元可转换票据以购买更多比特币，按照当前的币价，17.5亿美元可以购买19230枚BTC，足够将比特币的价格拉到10万以上，微策略的购买计划将会在这两个月内执行',
  video: {
    thumbnail: 'https://via.placeholder.com/335x168',
    duration: '4:46',
  },
  stats: {
    comments: '151',
    likes: '6.8万',
    shares: '1,871',
  },
  isFollowing: true,
};

const MOCK_COMMENTS: Comment[] = [
  {
    id: '1',
    author: {
      name: 'NBA',
      avatar: 'https://via.placeholder.com/40',
      isAuthor: true,
    },
    content: 'My book is now available online in Greek through this link. skroutz.gr/s/57451453/Mat...',
    time: '1小时前',
    likes: '1,871',
  },
  {
    id: '2',
    author: {
      name: '飞哥',
      avatar: 'https://via.placeholder.com/25',
    },
    content:
      '微策略将出售 17.5 亿美元可转换票据以购买更多比特币，按照当前的币价，17.5亿美元可以购买19230枚BTC，足够将比特币的价格拉到10万以上，微策略的购买计划将会在这两个月内执行，准备迎接比特币新的起飞 ',
    time: '1小时前',
    likes: '1,871',
  },
  {
    id: '3',
    author: {
      name: '虎哥',
      avatar: 'https://via.placeholder.com/25',
    },
    content: '微策略将出售 17.5 亿美元可转换票据以购买更多比特币，按照当前的币价，17.5亿美元可以购买19230枚BTC',
    time: '1小时前',
    likes: '1,871',
    replies: Array(9).fill(null),
  },
];

interface PostDetailPageProps {
  post?: Post;
  onClose?: () => void;
  onUserPress?: (userId: string) => void;
}

export default function PostDetailPage({ post = MOCK_POST, onClose, onUserPress }: PostDetailPageProps) {
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState<Comment[]>([]);
  const [sortBy, setSortBy] = useState<'hot' | 'new'>('hot');
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);

  const { token } = useAppStore();

  // 加载评论
  useEffect(() => {
    loadComments();
  }, [post.id]);

  const loadComments = async () => {
    try {
      setLoading(true);
      const fetchedComments = await fetchComments(post.id, token || undefined);
      setComments(fetchedComments);
    } catch (error) {
      console.error('加载评论失败:', error);
      // 使用模拟数据作为降级
      setComments(MOCK_COMMENTS);
    } finally {
      setLoading(false);
    }
  };

  // 发送评论
  const handleSendComment = async () => {
    if (!commentText.trim() || posting) return;

    setPosting(true);
    try {
      const newComment = await commentPost(post.id, commentText, token || undefined);
      setComments([newComment, ...comments]);
      setCommentText('');
    } catch (error) {
      console.error('发送评论失败:', error);
      // 降级处理：添加本地评论
      const localComment: Comment = {
        id: Date.now().toString(),
        postId: post.id,
        author: {
          id: 'me',
          name: '我',
          avatar: 'https://via.placeholder.com/25',
        },
        content: commentText,
        createdAt: new Date().toISOString(),
        likes: 0,
        isLiked: false,
      };
      setComments([localComment, ...comments]);
      setCommentText('');
    } finally {
      setPosting(false);
    }
  };

  // 渲染评论
  const renderComment = (comment: Comment) => (
    <View key={comment.id} style={styles.commentCard}>
      <Image source={{ uri: comment.author.avatar }} style={styles.commentAvatar} />
      <View style={styles.commentContent}>
        <View style={styles.commentHeader}>
          <Text style={styles.commentAuthor}>{comment.author.name}</Text>
          {comment.author.isAuthor && (
            <View style={styles.authorBadge}>
              <Text style={styles.authorBadgeText}>作者</Text>
            </View>
          )}
        </View>
        <Text style={styles.commentText}>{comment.content}</Text>
        <View style={styles.commentFooter}>
          <Text style={styles.commentTime}>{formatTime(comment.createdAt)}</Text>
          <View style={styles.commentActions}>
            <Ionicons
              name={comment.isLiked ? "heart" : "heart-outline"}
              size={20}
              color={comment.isLiked ? "#ff6b6b" : "#7A8080"}
            />
            <Text style={styles.commentLikes}>{formatNumber(comment.likes)}</Text>
          </View>
        </View>
        {comment.replies && comment.replies.length > 0 && (
          <TouchableOpacity style={styles.showRepliesButton}>
            <Text style={styles.showRepliesText}>展开{comment.replies.length}条回复</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* 顶部导航栏 */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#0A130F" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.moreButton}>
            <Ionicons name="ellipsis-horizontal" size={24} color="#0A130F" />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* 帖子主体 */}
          <View style={styles.postContainer}>
            {/* 用户信息 */}
            <View style={styles.postHeader}>
              <TouchableOpacity
                style={styles.userInfo}
                onPress={() => onUserPress?.(post.id)}
              >
                <Image source={{ uri: post.author.avatar }} style={styles.avatar} />
                <View>
                  <Text style={styles.userName}>{post.author.name}</Text>
                  <Text style={styles.postTime}>{post.time}</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.followButton,
                  post.isFollowing && styles.followingButton,
                ]}
              >
                <Text
                  style={[
                    styles.followButtonText,
                    post.isFollowing && styles.followingButtonText,
                  ]}
                >
                  {post.isFollowing ? '已关注' : '关注'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* 帖子内容 */}
            <Text style={styles.postContent}>{post.content}</Text>

            {/* 视频/图片 */}
            {post.video && (
              <TouchableOpacity style={styles.videoContainer}>
                <Image
                  source={{ uri: post.video.thumbnail }}
                  style={styles.videoThumbnail}
                />
                <View style={styles.videoOverlay}>
                  <View style={styles.videoDuration}>
                    <Text style={styles.videoDurationText}>{post.video.duration}</Text>
                  </View>
                  <Ionicons name="play-circle" size={48} color="rgba(255,255,255,0.9)" />
                </View>
              </TouchableOpacity>
            )}

            {/* 互动数据 */}
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Ionicons name="chatbubble-outline" size={20} color="#7A8080" />
                <Text style={styles.statText}>{post.stats.comments}</Text>
              </View>
              <View style={styles.statItem}>
                <Ionicons name="heart-outline" size={20} color="#7A8080" />
                <Text style={styles.statText}>{post.stats.likes}</Text>
              </View>
              <View style={styles.statItem}>
                <Ionicons name="repeat-outline" size={20} color="#7A8080" />
                <Text style={styles.statText}>{post.stats.shares}</Text>
              </View>
              <Ionicons name="share-outline" size={20} color="#7A8080" />
            </View>
          </View>

          {/* 评论区头部 */}
          <View style={styles.commentsHeader}>
            <Text style={styles.commentsCount}>{comments.length}条相关回复</Text>
            <View style={styles.sortButtons}>
              <TouchableOpacity onPress={() => setSortBy('hot')}>
                <Text style={[styles.sortButton, sortBy === 'hot' && styles.sortButtonActive]}>
                  热门
                </Text>
              </TouchableOpacity>
              <Text style={styles.sortDivider}>     </Text>
              <TouchableOpacity onPress={() => setSortBy('new')}>
                <Text style={[styles.sortButton, sortBy === 'new' && styles.sortButtonActive]}>
                  最新
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 评论列表 */}
          <View style={styles.commentsContainer}>
            {comments.map(renderComment)}
          </View>
        </ScrollView>

        {/* 底部评论输入框 */}
        <View style={styles.commentInputContainer}>
          <TextInput
            style={styles.commentInput}
            placeholder="发布你的回复"
            placeholderTextColor="#B4B4B4"
            value={commentText}
            onChangeText={setCommentText}
          />
          <TouchableOpacity onPress={handleSendComment} disabled={!commentText.trim()}>
            <Ionicons
              name="send"
              size={26}
              color={commentText.trim() ? '#8b5cf6' : '#B4B4B4'}
            />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#E9E9E9',
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  moreButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  scrollView: {
    flex: 1,
  },
  postContainer: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 24,
    borderBottomWidth: 8,
    borderBottomColor: '#F5F5F5',
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 9,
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
  followButton: {
    backgroundColor: '#0D0F0E',
    borderRadius: 19,
    paddingVertical: 5,
    paddingHorizontal: 16,
  },
  followingButton: {
    backgroundColor: '#A5ADAF',
  },
  followButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  followingButtonText: {
    color: '#FFFFFF',
  },
  postContent: {
    color: '#0A130F',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 10,
  },
  videoContainer: {
    position: 'relative',
    marginBottom: 10,
  },
  videoThumbnail: {
    width: '100%',
    height: 168,
    borderRadius: 8,
  },
  videoOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: 8,
  },
  videoDuration: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(4,4,4,0.5)',
    borderRadius: 2,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  videoDurationText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 68,
  },
  statText: {
    color: '#7A8080',
    fontSize: 12,
    marginLeft: 4,
  },
  commentsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  commentsCount: {
    color: '#0A130F',
    fontSize: 12,
    fontWeight: '600',
  },
  sortButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sortButton: {
    color: '#0A130F',
    fontSize: 11,
  },
  sortButtonActive: {
    fontWeight: 'bold',
  },
  sortDivider: {
    color: '#0A130F',
    fontSize: 11,
  },
  commentsContainer: {
    paddingHorizontal: 14,
  },
  commentCard: {
    flexDirection: 'row',
    marginBottom: 17,
  },
  commentAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 7,
  },
  commentContent: {
    flex: 1,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  commentAuthor: {
    color: '#0A130F',
    fontSize: 14,
    fontWeight: '600',
    marginRight: 8,
  },
  authorBadge: {
    backgroundColor: '#F8F8F8',
    borderRadius: 2,
    paddingVertical: 3,
    paddingHorizontal: 7,
  },
  authorBadgeText: {
    color: '#0A130F',
    fontSize: 9,
  },
  commentText: {
    color: '#0A130F',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
  },
  commentFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  commentTime: {
    color: '#7A8080',
    fontSize: 11,
  },
  commentActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  commentLikes: {
    color: '#7A8080',
    fontSize: 12,
    marginLeft: 4,
  },
  showRepliesButton: {
    marginTop: 5,
  },
  showRepliesText: {
    color: '#5C7FA6',
    fontSize: 12,
  },
  commentInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E9E9E9',
    backgroundColor: '#FFFFFF',
  },
  commentInput: {
    flex: 1,
    backgroundColor: '#F0F0F0',
    borderRadius: 19,
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#0A130F',
    marginRight: 10,
  },
});
