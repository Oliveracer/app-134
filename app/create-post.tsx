import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Video, AVPlaybackStatus } from 'expo-av';

interface MediaFile {
  uri: string;
  id: string;
  type: 'image' | 'video';
  duration?: number;
  size?: number;
}

export default function CreatePostScreen() {
  const router = useRouter();
  const [content, setContent] = useState('');
  const [selectedMedia, setSelectedMedia] = useState<MediaFile[]>([]);
  const [isPublishing, setIsPublishing] = useState(false);
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [isLoadingMedia, setIsLoadingMedia] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const videoRefs = useRef<{ [key: string]: Video }>({});
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // 选择媒体文件
  const pickMedia = async (mediaType: 'image' | 'video') => {
    if (selectedMedia.length >= 9) {
      Alert.alert('提示', '最多只能选择9个媒体文件');
      return;
    }

    try {
      setIsLoadingMedia(true);
      
      const options = {
        mediaTypes: mediaType === 'image' 
          ? ImagePicker.MediaTypeOptions.Images 
          : ImagePicker.MediaTypeOptions.Videos,
        allowsEditing: true,
        aspect: [4, 3] as [number, number],
        quality: 0.8,
        videoMaxDuration: 60, // 限制视频最长60秒
      };

      const result = await ImagePicker.launchImageLibraryAsync(options);

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        
        // 检查文件大小限制（视频最大50MB，图片最大10MB）
        const maxSize = mediaType === 'video' ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
        if (asset.fileSize && asset.fileSize > maxSize) {
          Alert.alert('文件过大', `${mediaType === 'video' ? '视频' : '图片'}文件不能超过${mediaType === 'video' ? '50MB' : '10MB'}`);
          return;
        }
        
        const newMedia: MediaFile = {
          uri: asset.uri,
          id: Date.now().toString(),
          type: mediaType,
          duration: asset.duration,
          size: asset.fileSize,
        };
        
        setSelectedMedia(prev => [...prev, newMedia]);
      }
    } catch (error) {
      console.log('选择媒体文件错误:', error);
      Alert.alert('错误', '选择媒体文件失败，请重试');
    } finally {
      setIsLoadingMedia(false);
    }
  };

  // 删除媒体文件
  const removeMedia = (id: string) => {
    // 如果删除的是正在播放的视频，停止播放
    if (playingVideoId === id) {
      setPlayingVideoId(null);
    }
    // 清理视频引用
    delete videoRefs.current[id];
    setSelectedMedia(prev => prev.filter(media => media.id !== id));
  };

  // 处理视频播放/暂停
  const handleVideoPress = async (videoId: string) => {
    try {
      if (playingVideoId === videoId) {
        // 暂停当前播放的视频
        const video = videoRefs.current[videoId];
        if (video) {
          await video.pauseAsync();
        }
        setPlayingVideoId(null);
      } else {
        // 停止其他正在播放的视频
        if (playingVideoId && videoRefs.current[playingVideoId]) {
          await videoRefs.current[playingVideoId].pauseAsync();
        }
        // 播放选中的视频
        const video = videoRefs.current[videoId];
        if (video) {
          await video.playAsync();
        }
        setPlayingVideoId(videoId);
      }
    } catch (error) {
      console.log('视频播放控制错误:', error);
    }
  };

  // 发布帖子
  const handlePublish = async () => {
    if (!content.trim()) {
      Alert.alert('提示', '请输入内容');
      return;
    }

    setIsPublishing(true);

    try {
      let uploadedMediaFiles = [];
      
      // 如果有媒体文件，先上传
      if (selectedMedia.length > 0) {
        const formData = new FormData();
        
        for (const media of selectedMedia) {
          // 创建文件对象
          const fileExtension = media.uri.split('.').pop() || (media.type === 'image' ? 'jpg' : 'mp4');
          const fileName = `media_${Date.now()}_${Math.random().toString(36).substring(2)}.${fileExtension}`;
          
          formData.append('files', {
            uri: media.uri,
            type: media.type === 'image' ? 'image/jpeg' : 'video/mp4',
            name: fileName,
          } as any);
        }
        
        // 上传媒体文件
        const uploadResponse = await fetch('http://localhost:3000/api/posts/upload', {
          method: 'POST',
          body: formData,
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        
        if (!uploadResponse.ok) {
          throw new Error('媒体文件上传失败');
        }
        
        const uploadResult = await uploadResponse.json();
        if (!uploadResult.success) {
          throw new Error(uploadResult.message || '媒体文件上传失败');
        }
        
        uploadedMediaFiles = uploadResult.data;
      }
      
      // 发布帖子
      const postResponse = await fetch('http://localhost:3000/api/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: content.trim(),
          mediaFiles: uploadedMediaFiles,
        }),
      });
      
      if (!postResponse.ok) {
        throw new Error('发布帖子失败');
      }
      
      const postResult = await postResponse.json();
      if (!postResult.success) {
        throw new Error(postResult.message || '发布帖子失败');
      }
      
      Alert.alert(
        '发布成功',
        '您的帖子已成功发布！',
        [
          {
            text: '确定',
            onPress: () => {
              // 清空表单
              setContent('');
              setSelectedMedia([]);
              // 返回广场页面
              router.back();
            },
          },
        ]
      );
    } catch (error) {
      console.error('发布帖子错误:', error);
      Alert.alert('发布失败', error instanceof Error ? error.message : '请稍后重试');
    } finally {
      setIsPublishing(false);
    }
  };

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleInputFocus = () => {
    setIsInputFocused(true);
    Animated.spring(scaleAnim, {
      toValue: 1.02,
      useNativeDriver: true,
    }).start();
  };

  const handleInputBlur = () => {
    setIsInputFocused(false);
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#667eea" />
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.gradientBackground}
      />
      
      {/* 导航栏 */}
      <Animated.View style={[styles.header, { opacity: fadeAnim }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>取消</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>发布动态</Text>
        <TouchableOpacity 
          onPress={handlePublish} 
          style={[styles.publishButton, isPublishing && styles.publishButtonDisabled]}
          disabled={isPublishing}
        >
          <Text style={[styles.publishText, isPublishing && styles.publishTextDisabled]}>
            {isPublishing ? '发布中...' : '发布'}
          </Text>
        </TouchableOpacity>
      </Animated.View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* 内容编辑区 */}
        <Animated.View style={[styles.inputSection, { opacity: fadeAnim }]}>
          <View style={styles.inputCard}>
            <Animated.View style={[styles.inputContainer, { transform: [{ scale: scaleAnim }] }]}>
              <TextInput
                style={[
                  styles.contentInput,
                  isInputFocused && styles.contentInputFocused
                ]}
                placeholder="分享你的想法..."
                placeholderTextColor="#a0a0a0"
                value={content}
                onChangeText={setContent}
                maxLength={500}
                multiline={true}
                textAlignVertical="top"
                onFocus={handleInputFocus}
                onBlur={handleInputBlur}
              />
            </Animated.View>
            <Text style={styles.charCount}>{content.length}/500</Text>
          </View>
        </Animated.View>

        {/* 媒体上传区域 */}
        <Animated.View style={[styles.mediaSection, { opacity: fadeAnim }]}>
          <View style={styles.mediaCard}>
            <Text style={styles.sectionTitle}>添加媒体</Text>
            <View style={styles.mediaGrid}>
            {selectedMedia.map((media) => (
              <View key={media.id} style={styles.mediaItem}>
                {media.type === 'image' ? (
                  <Image source={{ uri: media.uri }} style={styles.selectedMedia} />
                ) : (
                   <View style={styles.videoContainer}>
                     <Video
                       ref={(ref) => {
                         if (ref) {
                           videoRefs.current[media.id] = ref;
                         }
                       }}
                       source={{ uri: media.uri }}
                       style={styles.selectedMedia}
                       shouldPlay={playingVideoId === media.id}
                       isLooping={false}
                       resizeMode="cover"
                       useNativeControls={false}
                       onPlaybackStatusUpdate={(status: AVPlaybackStatus) => {
                         if (status.isLoaded && status.didJustFinish) {
                           setPlayingVideoId(null);
                         }
                       }}
                     />
                     <View style={styles.videoOverlay}>
                       <TouchableOpacity 
                         style={styles.playButton}
                         onPress={() => handleVideoPress(media.id)}
                       >
                         <Text style={styles.playIcon}>
                           {playingVideoId === media.id ? '⏸' : '▶'}
                         </Text>
                       </TouchableOpacity>
                       {media.duration && (
                         <View style={styles.durationBadge}>
                           <Text style={styles.durationText}>
                             {Math.floor(media.duration / 1000)}s
                           </Text>
                         </View>
                       )}
                     </View>
                   </View>
                 )}
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={() => removeMedia(media.id)}
                >
                  <Text style={styles.removeText}>×</Text>
                </TouchableOpacity>
              </View>
            ))}
            
            {selectedMedia.length < 9 && (
              <View style={styles.addButtonsContainer}>
                <TouchableOpacity 
                  style={[styles.addMediaButton, isLoadingMedia && styles.addMediaButtonDisabled]} 
                  onPress={() => pickMedia('image')}
                  disabled={isLoadingMedia}
                >
                  <Text style={styles.addMediaText}>📷</Text>
                  <Text style={styles.addMediaLabel}>
                    {isLoadingMedia ? '加载中...' : '图片'}
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.addMediaButton, isLoadingMedia && styles.addMediaButtonDisabled]} 
                  onPress={() => pickMedia('video')}
                  disabled={isLoadingMedia}
                >
                  <Text style={styles.addMediaText}>🎥</Text>
                  <Text style={styles.addMediaLabel}>
                    {isLoadingMedia ? '加载中...' : '视频'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}</View>
            <Text style={styles.mediaHint}>最多可添加9个媒体文件（图片或视频）</Text>
          </View>
        </Animated.View>

        {/* 底部间距 */}
        <View style={styles.bottomSpace} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  gradientBackground: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 200,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'transparent',
    elevation: 0,
    shadowOpacity: 0,
  },
  backButton: {
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  backText: {
    fontSize: 16,
    color: '#ffffff',
    fontWeight: '500',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  publishButton: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  publishButtonDisabled: {
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    shadowOpacity: 0,
    elevation: 0,
  },
  publishText: {
    fontSize: 14,
    color: '#667eea',
    fontWeight: '600',
  },
  publishTextDisabled: {
    color: '#999999',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  inputSection: {
    marginTop: 20,
  },
  inputCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  inputContainer: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  contentInput: {
    fontSize: 16,
    color: '#333333',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
    minHeight: 120,
    maxHeight: 200,
  },
  contentInputFocused: {
    borderColor: '#667eea',
    backgroundColor: '#ffffff',
    shadowColor: '#667eea',
    shadowOffset: {
      width: 0,
      height: 0,
    },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  charCount: {
    fontSize: 12,
    color: '#999999',
    textAlign: 'right',
    marginTop: 12,
  },
  mediaSection: {
    marginTop: 24,
  },
  mediaCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 12,
  },
  mediaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  mediaItem: {
    position: 'relative',
    width: 100,
    height: 100,
  },
  selectedMedia: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  videoContainer: {
    position: 'relative',
    width: '100%',
    height: '100%',
  },
  videoOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 8,
  },
  playButton: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -15 }, { translateY: -15 }],
    width: 30,
    height: 30,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playIcon: {
    fontSize: 16,
    color: 'white',
    textAlign: 'center',
  },
  durationBadge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
  },
  durationText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '500',
  },
  removeButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#ff4757',
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeText: {
    fontSize: 16,
    color: '#ffffff',
    fontWeight: 'bold',
  },
  addButtonsContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  addMediaButton: {
    width: 46,
    height: 100,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#667eea',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(102, 126, 234, 0.05)',
    shadowColor: '#667eea',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  addMediaButtonDisabled: {
    opacity: 0.5,
    backgroundColor: '#e0e0e0',
    borderColor: '#cccccc',
    shadowOpacity: 0,
    elevation: 0,
  },
  addMediaText: {
    fontSize: 20,
    marginBottom: 4,
  },
  addMediaLabel: {
    fontSize: 10,
    color: '#667eea',
    textAlign: 'center',
    fontWeight: '500',
  },
  mediaHint: {
    fontSize: 12,
    color: '#999999',
    marginTop: 12,
    textAlign: 'center',
  },
  bottomSpace: {
    height: 40,
  },
});