// 发现页面
import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert, StyleSheet, RefreshControl, TextInput, Image, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Post } from '@/app/(socialtabs)/store';
import { useAppStore } from '@/app/(socialtabs)/store';
import * as ImagePicker from 'expo-image-picker';
import { ToastManager } from '@/utils/toast';

interface DiscoverPageProps {
  onPostPress: (post: Post) => void;
}

export const DiscoverPage: React.FC<DiscoverPageProps> = ({ onPostPress }) => {
  const [moments, setMoments] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  
  const { user, token, isAuthenticated } = useAppStore();

  // 在 DiscoverPage 组件中添加状态管理
  const [showAddMomentModal, setShowAddMomentModal] = useState(false);
  const [momentText, setMomentText] = useState('');
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [publishing, setPublishing] = useState(false);

  // 加载朋友圈数据
  const loadMoments = async () => {
    setLoading(true);
    try {
      const response = await fetch('https://lifechat.life/api/moment/list');
      if (response.ok) {
        const data = await response.json();
        
        console.log('API响应数据:', data);
        console.log('数据类型:', typeof data);
        console.log('数组长度:', data.length);
        
        // 修复：API直接返回数组，不是 {moments: [...]} 格式
        const processedMoments = data.map((moment: any) => {
          console.log('处理单个moment:', moment);
          let avatarUrl = moment.user?.avatar;
          if (avatarUrl && avatarUrl.includes('api.dicebear.com') && avatarUrl.includes('svg')) {
            avatarUrl = avatarUrl.replace('/svg?', '/png?');
          }
          return {
            id: moment.id,
            user_id: moment.user?.id || 0,
            content: moment.content,
            images: moment.images || [],
            time: moment.time,
            author: moment.user?.name || `用户${moment.user?.id || '未知'}`,
            avatar: avatarUrl,
            likes: moment.likes?.length || 0,
            comments: moment.comments?.length || 0,
            commentList: moment.comments || [],
            // 新增：点赞用户列表和评论列表
            likeUsers: moment.likes || [],
            commentUsers: moment.comments || [],
            // 新增：当前用户是否已点赞
            isLiked: moment.likes?.some((likeUser: any) => 
              likeUser === user?.nickname || likeUser === user?.username
            ) || false
          };
        });
        
        console.log('处理后的moments:', processedMoments);
        setMoments(processedMoments);
      } else {
        console.log('API响应失败:', response.status, response.statusText);
        throw new Error('获取数据失败');
      }
    } catch (error) {
      console.error('加载朋友圈失败:', error);
      Alert.alert('加载失败', '无法获取朋友圈数据，请检查网络连接');
    } finally {
      setLoading(false);
    }
  };

  // 下拉刷新
  const onRefresh = async () => {
    setRefreshing(true);
    await loadMoments();
    setRefreshing(false);
  };

  useEffect(() => {
    loadMoments();
  }, []);

  // 处理点赞/取消点赞 - 完善功能
  const handleLike = async (momentId: string, currentLiked: boolean) => {
    if (!isAuthenticated || !token) {
      ToastManager.error({
        title: '请先登录',
        message: '登录后才能点赞',
      });
      return;
    }

    try {
      console.log('🎯 开始点赞操作:', {
        momentId,
        currentLiked,
        userId: user?.id,
        action: currentLiked ? 'unlike' : 'like'
      });

      const response = await fetch('https://lifechat.life/api/moment/like', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          moment_id: momentId,
          user_id: Number(user?.id) || 0,
          action: currentLiked ? 'unlike' : 'like'
        })
      });

      console.log('📡 点赞API响应状态:', response.status);

      if (response.ok) {
        const result = await response.json();
        console.log('✅ 点赞API响应数据:', result);

        // 更新本地状态
        setMoments(prev => prev.map(moment => {
          if (moment.id === momentId) {
            const newLiked = !currentLiked;
            const newLikesCount = currentLiked ? (moment.likes || 0) - 1 : (moment.likes || 0) + 1;
            
            console.log('🔄 更新本地状态:', {
              momentId,
              newLiked,
              newLikesCount
            });

            return {
              ...moment,
              isLiked: newLiked,
              likes: newLikesCount
            };
          }
          return moment;
        }));

        ToastManager.success({
          title: currentLiked ? '取消点赞' : '点赞成功',
          message: currentLiked ? '已取消点赞' : '点赞成功！',
        });
      } else {
        const errorData = await response.json();
        console.error('❌ 点赞API错误:', errorData);
        throw new Error(errorData.error || '操作失败');
      }
    } catch (error) {
      console.error('❌ 点赞操作失败:', error);
      ToastManager.error({
        title: '操作失败',
        message: error instanceof Error ? error.message : '网络错误，请重试',
      });
    }
  };

  // 处理评论提交 - 完善功能
  const handleComment = async (momentId: string) => {
    if (!isAuthenticated || !token) {
      ToastManager.error({
        title: '请先登录',
        message: '登录后才能评论',
      });
      return;
    }

    if (!commentText.trim()) {
      ToastManager.error({
        title: '评论不能为空',
        message: '请输入评论内容',
      });
      return;
    }

    try {
      console.log('🎯 开始评论操作:', {
        momentId,
        userId: user?.id,
        content: commentText.trim()
      });

      const response = await fetch('https://lifechat.life/api/moment/comment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          moment_id: momentId,
          user_id: user?.id,
          content: commentText.trim(),
          time: new Date().toLocaleString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          }).replace(/\//g, '-')
        })
      });

      console.log('📡 评论API响应状态:', response.status);

      if (response.ok) {
        const result = await response.json();
        console.log('✅ 评论API响应数据:', result);

        // 更新本地状态
        setMoments(prev => prev.map(moment => {
          if (moment.id === momentId) {
            const newComment = {
              id: `temp_${Date.now()}`,
              content: commentText.trim(),
              time: new Date().toLocaleString('zh-CN', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: true
              }),
              user: {
                id: Number(user?.id) || 0,
                name: user?.nickname || user?.username || '未知用户'
              }
            };

            console.log('🔄 更新本地评论状态:', {
              momentId,
              newComment
            });

            return {
              ...moment,
              comments: (moment.comments || 0) + 1,
              commentList: [
                ...(moment.commentList || []),
                newComment
              ]
            };
          }
          return moment;
        }));
        
        setCommentText('');
        setReplyingTo(null);
        
        ToastManager.success({
          title: '评论成功',
          message: '评论已发布',
        });
      } else {
        const errorData = await response.json();
        console.error('❌ 评论API错误:', errorData);
        throw new Error(errorData.error || '评论失败');
      }
    } catch (error) {
      console.error('❌ 评论失败:', error);
      ToastManager.error({
        title: '评论失败',
        message: error instanceof Error ? error.message : '网络错误，请重试',
      });
    }
  };

  // 渲染帖子内容，支持图片标识
  const renderPostContent = (content: string, images: string[]) => {
    let displayContent = content;
    
    // 如果有图片，添加图片标识
    if (images && images.length > 0) {
      const imageIndicators = images.map(() => ' [图片]').join('');
      displayContent = content + imageIndicators;
    }
    
    return (
      <Text style={styles.postContent}>
        {displayContent}
      </Text>
    );
  };

  // 添加发布动态的模态框
  const renderAddMomentModal = () => (
    <Modal
      visible={showAddMomentModal}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowAddMomentModal(false)}>
            <Ionicons name="close" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>发布动态</Text>
          <TouchableOpacity 
            style={[styles.publishButton, publishing && styles.publishButtonDisabled]}
            onPress={handlePublishMoment}
            disabled={publishing || (!momentText.trim() && selectedImages.length === 0)}
          >
            <Text style={[styles.publishButtonText, publishing && styles.publishButtonTextDisabled]}>
              {publishing ? '发布中...' : '发布'}
            </Text>
          </TouchableOpacity>
        </View>
        
        <ScrollView style={styles.modalContent}>
          {/* 文本输入区域 */}
          <View style={styles.textInputSection}>
            <TextInput
              style={styles.momentTextInput}
              placeholder="分享你的生活点滴..."
              placeholderTextColor="#999"
              value={momentText}
              onChangeText={setMomentText}
              multiline
              maxLength={500}
              textAlignVertical="top"
            />
            <Text style={styles.characterCount}>
              {momentText.length}/500
            </Text>
          </View>
          
          {/* 图片选择区域 */}
          <View style={styles.imageSection}>
            <View style={styles.imageSectionHeader}>
              <Text style={styles.sectionTitle}>添加图片</Text>
              <Text style={styles.imageCountText}>
                {selectedImages.length}/9
              </Text>
            </View>
            
            <View style={styles.imageGrid}>
              {/* 已选择的图片 */}
              {selectedImages.map((imageUri, index) => (
                <View key={index} style={styles.imageItem}>
                  <Image 
                    source={{ uri: imageUri }} 
                    style={styles.selectedImage}
                    resizeMode="cover"
                  />
                  <TouchableOpacity 
                    style={styles.removeImageButton}
                    onPress={() => handleRemoveImage(index)}
                  >
                    <Ionicons name="close-circle" size={20} color="#fff" />
                  </TouchableOpacity>
                </View>
              ))}
              
              {/* 添加图片按钮 */}
              {selectedImages.length < 9 && (
                <TouchableOpacity 
                  style={styles.addImageButton}
                  onPress={handleAddImage}
                >
                  <Ionicons name="camera" size={32} color="#8b5cf6" />
                  <Text style={styles.addImageText}>添加图片</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );

  // 处理添加图片
  const handleAddImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        ToastManager.error({
          title: '权限不足',
          message: '需要访问图片库权限才能选择图片',
        });
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        selectionLimit: 9 - selectedImages.length,
        quality: 0.8,
        aspect: [4, 3],
      });

      if (!result.canceled && result.assets) {
        const newImages = result.assets.map(asset => asset.uri);
        setSelectedImages(prev => [...prev, ...newImages]);
      }
    } catch (error) {
      console.error('选择图片失败:', error);
      ToastManager.error({
        title: '选择图片失败',
        message: '请重试',
      });
    }
  };

  // 处理移除图片
  const handleRemoveImage = (index: number) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index));
  };

  // 处理发布动态
  const handlePublishMoment = async () => {
    if (!momentText.trim() && selectedImages.length === 0) {
      ToastManager.error({
        title: '内容不能为空',
        message: '请输入文字或选择图片',
      });
      return;
    }

    try {
      setPublishing(true);
      
      // 先上传图片到IPFS
      let uploadedImageUrls: string[] = [];
      if (selectedImages.length > 0) {
        for (const imageUri of selectedImages) {
          const formData = new FormData();
          formData.append('file', {
            uri: imageUri,
            type: 'image/jpeg',
            name: `moment_${Date.now()}.jpg`,
          } as any);
          
          const response = await fetch('https://lifechat.life/api/upload', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
            },
            body: formData,
          });
          
          if (response.ok) {
            const data = await response.json();
            uploadedImageUrls.push(data.url);
          } else {
            throw new Error('图片上传失败');
          }
        }
      }
      
      // 发布动态
      const { publishMoment } = useAppStore.getState();
      await publishMoment(momentText.trim(), uploadedImageUrls);
      
      ToastManager.success({
        title: '发布成功',
        message: '动态已发布',
      });
      
      // 重置表单并关闭模态框
      setMomentText('');
      setSelectedImages([]);
      setShowAddMomentModal(false);
      
      // 刷新动态列表
      // 这里可以调用父组件的刷新方法
      loadMoments(); // 刷新动态列表
      
    } catch (error) {
      console.error('发布动态失败:', error);
      ToastManager.error({
        title: '发布失败',
        message: error instanceof Error ? error.message : '网络错误，请重试',
      });
    } finally {
      setPublishing(false);
    }
  };

  // 在页面头部添加加号按钮
  const renderHeader = () => (
    <View style={styles.pageHeader}>
      <Text style={styles.pageTitle}>社区</Text>
      <TouchableOpacity 
        style={styles.addButton}
        onPress={() => setShowAddMomentModal(true)}
      >
        <Ionicons name="add" size={24} color="#8b5cf6" />
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.pageContent}>
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>社区</Text>
        </View>
        <View style={styles.loadingContainer}>
          <Text>加载中...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.pageContent}>
      {renderHeader()}
      
      <ScrollView 
        style={styles.postList}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {moments.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>暂无动态</Text>
          </View>
        ) : (
          moments.map((moment) => (
            <View key={moment.id} style={styles.postItem}>
              {/* 帖子头部 */}
              <TouchableOpacity 
                style={styles.postHeader}
                onPress={() => onPostPress(moment)}
              >
                <View style={styles.avatar}>
                  {moment.avatar ? (
                    <Image 
                      source={{ uri: moment.avatar }} 
                      style={styles.avatarImage}
                      onError={(error) => {
                        console.error('头像加载失败:', error);
                        console.log('失败的头像URL:', moment.avatar);
                      }}
                      onLoad={() => {
                        console.log('头像加载成功:', moment.avatar);
                      }}
                    />
                  ) : (
                    <Text style={styles.avatarText}>
                      {moment.author?.charAt(0) || '?'}
                    </Text>
                  )}
                </View>
                <View style={styles.postInfo}>
                  <Text style={styles.postAuthor}>{moment.author}</Text>
                  <Text style={styles.postTime}>{moment.time}</Text>
                </View>
              </TouchableOpacity>
              
              {/* 帖子内容 */}
              <TouchableOpacity 
                onPress={() => onPostPress(moment)}
                style={styles.postContentContainer}
              >
                {renderPostContent(moment.content, moment.images)}
              </TouchableOpacity>
              
              {/* 帖子图片 */}
              {moment.images && moment.images.length > 0 && (
                <TouchableOpacity 
                  onPress={() => onPostPress(moment)}
                  style={styles.postImages}
                >
                  {moment.images.slice(0, 3).map((imageUrl, index) => (
                    <View key={index} style={styles.imageContainer}>
                      <Image 
                        source={{ uri: imageUrl }} 
                        style={styles.postImage}
                        resizeMode="cover"
                        onError={(error) => {
                          console.error(`图片${index}加载失败:`, error);
                        }}
                      />
                    </View>
                  ))}
                  {moment.images.length > 3 && (
                    <View style={styles.moreImages}>
                      <Text style={styles.moreImagesText}>+{moment.images.length - 3}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              )}
              
              {/* 帖子操作栏 */}
              <View style={styles.postActions}>
                <TouchableOpacity 
                  style={styles.actionButton}
                  onPress={() => handleLike(moment.id, moment.isLiked || false)}
                >
                  <Ionicons 
                    name={moment.isLiked ? "heart" : "heart-outline"} 
                    size={20} 
                    color={moment.isLiked ? "#ff4757" : "#666"} 
                  />
                  <Text style={[
                    styles.actionText,
                    moment.isLiked && styles.likedText
                  ]}>
                    {moment.likes}
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.actionButton}
                  onPress={() => setReplyingTo(replyingTo === moment.id ? null : moment.id)}
                >
                  <Ionicons name="chatbubble-outline" size={20} color="#666" />
                  <Text style={styles.actionText}>{moment.comments}</Text>
                </TouchableOpacity>
              </View>
              
              {/* 评论输入框 */}
              {replyingTo === moment.id && (
                <View style={styles.commentInput}>
                  <TextInput
                    style={styles.commentTextInput}
                    placeholder="写评论..."
                    value={commentText}
                    onChangeText={setCommentText}
                    multiline
                  />
                  <TouchableOpacity 
                    style={styles.commentSendButton}
                    onPress={() => handleComment(moment.id)}
                  >
                    <Ionicons name="send" size={20} color="#8b5cf6" />
                  </TouchableOpacity>
                </View>
              )}
              
              {/* 显示最新评论 */}
              {moment.commentList && moment.commentList.length > 0 && (
                <View style={styles.recentComments}>
                  {moment.commentList.slice(0, 2).map((comment: any, index: number) => (
                    <View key={comment.id || index} style={styles.recentComment}>
                      <Text style={styles.commentAuthor}>
                        {comment.user?.name || '未知用户'}:
                      </Text>
                      <Text style={styles.commentText}>{comment.content}</Text>
                    </View>
                  ))}
                  {moment.commentList.length > 2 && (
                    <TouchableOpacity 
                      style={styles.viewMoreComments}
                      onPress={() => onPostPress(moment)}
                    >
                      <Text style={styles.viewMoreText}>
                        查看全部{moment.comments}条评论
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          ))
        )}
      </ScrollView>
      
      {/* 添加动态模态框 */}
      {renderAddMomentModal()}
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
  pageTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  headerButton: {
    padding: 8,
  },
  postList: {
    flex: 1,
    padding: 20,
  },
  postItem: {
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
    overflow: 'hidden',
  },
  avatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#8b5cf6',
  },
  postInfo: {
    flex: 1,
  },
  postAuthor: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  postTime: {
    fontSize: 12,
    color: '#999',
  },
  postContentContainer: {
    marginBottom: 10,
  },
  postContent: {
    fontSize: 16,
    color: '#333',
    lineHeight: 22,
  },
  postImages: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  imageContainer: {
    width: 80,
    height: 80,
    marginRight: 5,
    borderRadius: 8,
    overflow: 'hidden',
  },
  postImage: {
    width: '100%',
    height: '100%',
  },
  moreImages: {
    width: 80,
    height: 80,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  moreImagesText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  postActions: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 20,
    paddingVertical: 5,
  },
  actionText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 5,
  },
  likedText: {
    color: '#ff4757',
  },
  commentInput: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: '#f8f9fa',
    borderRadius: 20,
  },
  commentTextInput: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    maxHeight: 80,
  },
  commentSendButton: {
    marginLeft: 10,
    padding: 5,
  },
  recentComments: {
    backgroundColor: '#f8f9fa',
    padding: 10,
    borderRadius: 8,
  },
  recentComment: {
    flexDirection: 'row',
    marginBottom: 5,
  },
  commentAuthor: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8b5cf6',
    marginRight: 5,
  },
  commentText: {
    fontSize: 12,
    color: '#666',
    flex: 1,
  },
  viewMoreComments: {
    marginTop: 5,
  },
  viewMoreText: {
    fontSize: 12,
    color: '#8b5cf6',
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 50,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
  },
  // 新增样式
  addButton: {
    padding: 8,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 50, // 留出顶部状态栏高度
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
    textAlign: 'center',
  },
  publishButton: {
    backgroundColor: '#8b5cf6',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  publishButtonDisabled: {
    backgroundColor: '#ccc',
    opacity: 0.7,
  },
  publishButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  publishButtonTextDisabled: {
    color: '#999',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  textInputSection: {
    marginBottom: 20,
  },
  momentTextInput: {
    fontSize: 16,
    color: '#333',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 15,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  characterCount: {
    fontSize: 12,
    color: '#999',
    textAlign: 'right',
    marginTop: 5,
  },
  imageSection: {
    marginBottom: 20,
  },
  imageSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  imageCountText: {
    fontSize: 14,
    color: '#999',
  },
  imageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  imageItem: {
    width: '32%', // 每行3个
    aspectRatio: 1,
    marginBottom: 10,
    position: 'relative',
  },
  selectedImage: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  removeImageButton: {
    position: 'absolute',
    top: 5,
    right: 5,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 10,
    padding: 5,
  },
  addImageButton: {
    width: '32%', // 每行3个
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    marginBottom: 10,
  },
  addImageText: {
    fontSize: 12,
    color: '#8b5cf6',
    marginTop: 5,
  },
  publishOptions: {
    marginTop: 20,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  optionText: {
    fontSize: 16,
    color: '#333',
    flex: 1,
    marginLeft: 10,
  },
  
});