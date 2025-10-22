import React, { useState } from 'react';
import {
  SafeAreaView,
  View,
  ScrollView,
  Text,
  Image,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

interface CreatePostPageProps {
  onClose?: () => void;
  onPublish?: (content: string, images: string[], video?: string) => void;
}

export default function CreatePostPage({ onClose, onPublish }: CreatePostPageProps) {
  const [content, setContent] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [video, setVideo] = useState<string | null>(null);

  // 选择图片
  const pickImages = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 0.8,
        selectionLimit: 3,
      });

      if (!result.canceled && result.assets) {
        const newImages = result.assets.map((asset) => asset.uri);
        setImages((prev) => [...prev, ...newImages].slice(0, 3));
        setVideo(null); // 选择图片后清除视频
      }
    } catch (error) {
      Alert.alert('错误', '选择图片失败');
    }
  };

  // 选择视频
  const pickVideo = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        setVideo(result.assets[0].uri);
        setImages([]); // 选择视频后清除图片
      }
    } catch (error) {
      Alert.alert('错误', '选择视频失败');
    }
  };

  // 删除图片
  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  // 发布帖子
  const handlePublish = () => {
    if (!content.trim() && images.length === 0 && !video) {
      Alert.alert('提示', '请输入内容或添加图片/视频');
      return;
    }

    onPublish?.(content, images, video || undefined);
    onClose?.();
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* 顶部导航栏 */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
          <Ionicons name="close" size={24} color="#0A130F" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>发表帖子</Text>
        <TouchableOpacity
          onPress={handlePublish}
          style={[
            styles.publishButton,
            (!content.trim() && images.length === 0 && !video) && styles.publishButtonDisabled,
          ]}
          disabled={!content.trim() && images.length === 0 && !video}
        >
          <Text style={styles.publishButtonText}>发布</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* 文本输入区 */}
        <TextInput
          style={styles.textInput}
          placeholder="发生了什么？"
          placeholderTextColor="#7A8080"
          multiline
          value={content}
          onChangeText={setContent}
          autoFocus
          textAlignVertical="top"
        />

        {/* 图片预览 */}
        {images.length > 0 && (
          <View style={styles.imagesContainer}>
            {images.map((uri, index) => (
              <View key={index} style={styles.imageWrapper}>
                <Image source={{ uri }} style={styles.previewImage} />
                <TouchableOpacity
                  style={styles.removeImageButton}
                  onPress={() => removeImage(index)}
                >
                  <Ionicons name="close-circle" size={24} color="#fff" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* 视频预览 */}
        {video && (
          <View style={styles.videoContainer}>
            <View style={styles.videoPlaceholder}>
              <Ionicons name="play-circle" size={48} color="#fff" />
              <View style={styles.videoDuration}>
                <Text style={styles.videoDurationText}>0:07</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.removeVideoButton}
              onPress={() => setVideo(null)}
            >
              <Ionicons name="close-circle" size={24} color="#fff" />
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* 底部工具栏 */}
      <View style={styles.toolbar}>
        <TouchableOpacity
          style={styles.toolButton}
          onPress={pickImages}
          disabled={!!video}
        >
          <Ionicons
            name="images-outline"
            size={24}
            color={video ? '#ccc' : '#8b5cf6'}
          />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.toolButton}
          onPress={pickVideo}
          disabled={images.length > 0}
        >
          <Ionicons
            name="videocam-outline"
            size={24}
            color={images.length > 0 ? '#ccc' : '#8b5cf6'}
          />
        </TouchableOpacity>
        <TouchableOpacity style={styles.toolButton} disabled>
          <Ionicons name="location-outline" size={24} color="#ccc" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.toolButton} disabled>
          <Ionicons name="happy-outline" size={24} color="#ccc" />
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
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#E9E9E9',
  },
  closeButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  headerTitle: {
    color: '#0D0F0E',
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
  },
  publishButton: {
    backgroundColor: '#21C161',
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  publishButtonDisabled: {
    backgroundColor: '#E9E9E9',
  },
  publishButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  textInput: {
    padding: 14,
    fontSize: 15,
    color: '#0A130F',
    minHeight: 200,
  },
  imagesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 14,
    gap: 8,
  },
  imageWrapper: {
    position: 'relative',
  },
  previewImage: {
    width: 81,
    height: 81,
    borderRadius: 8,
  },
  removeImageButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 12,
  },
  videoContainer: {
    paddingHorizontal: 14,
    position: 'relative',
  },
  videoPlaceholder: {
    height: 200,
    backgroundColor: '#000',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoDuration: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 4,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  videoDurationText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  removeVideoButton: {
    position: 'absolute',
    top: -8,
    right: 6,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 12,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E9E9E9',
  },
  toolButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
});
