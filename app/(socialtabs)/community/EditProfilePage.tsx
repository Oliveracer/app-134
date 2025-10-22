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

interface EditProfilePageProps {
  initialData?: {
    avatar?: string;
    coverImage?: string;
    username?: string;
    bio?: string;
  };
  onClose?: () => void;
  onSave?: (data: { avatar?: string; coverImage?: string; username: string; bio: string }) => void;
}

export default function EditProfilePage({ initialData, onClose, onSave }: EditProfilePageProps) {
  const [avatar, setAvatar] = useState(initialData?.avatar || '');
  const [coverImage, setCoverImage] = useState(initialData?.coverImage || '');
  const [username, setUsername] = useState(initialData?.username || '');
  const [bio, setBio] = useState(initialData?.bio || '');

  // 选择头像
  const pickAvatar = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        setAvatar(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert('错误', '选择头像失败');
    }
  };

  // 选择封面图
  const pickCoverImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        setCoverImage(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert('错误', '选择封面图失败');
    }
  };

  // 保存资料
  const handleSave = () => {
    if (!username.trim()) {
      Alert.alert('提示', '请输入昵称');
      return;
    }

    onSave?.({
      avatar,
      coverImage,
      username: username.trim(),
      bio: bio.trim(),
    });
    onClose?.();
  };

  const canSave = username.trim().length > 0;

  return (
    <SafeAreaView style={styles.container}>
      {/* 顶部导航栏 */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose}>
          <Text style={styles.cancelButton}>取消</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>编辑个人资料</Text>
        <TouchableOpacity
          onPress={handleSave}
          disabled={!canSave}
        >
          <Text style={[styles.saveButton, !canSave && styles.saveButtonDisabled]}>
            保存
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* 封面图和头像编辑区 */}
        <View style={styles.coverContainer}>
          <TouchableOpacity
            style={styles.coverImageButton}
            onPress={pickCoverImage}
            activeOpacity={0.9}
          >
            {coverImage ? (
              <Image source={{ uri: coverImage }} style={styles.coverImage} />
            ) : (
              <View style={styles.coverPlaceholder}>
                <Ionicons name="image-outline" size={32} color="#fff" />
              </View>
            )}
            <View style={styles.coverOverlay}>
              <Ionicons name="camera" size={20} color="#fff" />
            </View>
          </TouchableOpacity>

          {/* 头像编辑按钮 */}
          <TouchableOpacity
            style={styles.avatarContainer}
            onPress={pickAvatar}
            activeOpacity={0.9}
          >
            {avatar ? (
              <Image source={{ uri: avatar }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person-outline" size={24} color="#7A8080" />
              </View>
            )}
            <View style={styles.avatarEditButton}>
              <Ionicons name="camera" size={14} color="#fff" />
            </View>
          </TouchableOpacity>
        </View>

        {/* 表单区域 */}
        <View style={styles.formContainer}>
          {/* 昵称输入 */}
          <View style={styles.formGroup}>
            <View style={styles.formDivider} />
            <View style={styles.formRow}>
              <Text style={styles.formLabel}>昵称</Text>
              <TextInput
                style={styles.formInput}
                placeholder="添加你的姓名"
                placeholderTextColor="#7A8080"
                value={username}
                onChangeText={setUsername}
                maxLength={30}
              />
            </View>
          </View>

          {/* 简介输入 */}
          <View style={styles.formGroup}>
            <View style={styles.formDivider} />
            <View style={styles.formRow}>
              <Text style={styles.formLabel}>简介</Text>
              <TextInput
                style={[styles.formInput, styles.bioInput]}
                placeholder="在你的个人资料中添加简介"
                placeholderTextColor="#7A8080"
                value={bio}
                onChangeText={setBio}
                multiline
                maxLength={160}
                textAlignVertical="top"
              />
            </View>
          </View>

          <View style={styles.formDivider} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000AB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    marginTop: 117,
  },
  cancelButton: {
    color: '#0A130F',
    fontSize: 14,
  },
  headerTitle: {
    color: '#0A130F',
    fontSize: 14,
    fontWeight: '600',
  },
  saveButton: {
    color: '#0A130F',
    fontSize: 14,
    fontWeight: '600',
  },
  saveButtonDisabled: {
    color: '#7A8080',
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  coverContainer: {
    position: 'relative',
    marginBottom: 41,
  },
  coverImageButton: {
    width: '100%',
    height: 120,
    position: 'relative',
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  coverPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#7A8080',
    justifyContent: 'center',
    alignItems: 'center',
  },
  coverOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'absolute',
    bottom: -41,
    left: 16,
    width: 82,
    height: 82,
  },
  avatar: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 4,
    borderColor: '#FFFFFF',
  },
  avatarPlaceholder: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: '#E9E9E9',
    borderWidth: 4,
    borderColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarEditButton: {
    position: 'absolute',
    bottom: 0,
    left: 16,
    width: 49,
    height: 49,
    borderRadius: 10,
    backgroundColor: '#00000066',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  formContainer: {
    paddingTop: 24,
  },
  formGroup: {
    marginBottom: 19,
  },
  formDivider: {
    height: 1,
    backgroundColor: '#E9E9E9',
    marginBottom: 18,
  },
  formRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 15,
  },
  formLabel: {
    color: '#0A130F',
    fontSize: 13,
    fontWeight: 'bold',
    width: 60,
    marginRight: 19,
  },
  formInput: {
    flex: 1,
    color: '#0A130F',
    fontSize: 13,
    padding: 0,
  },
  bioInput: {
    minHeight: 60,
  },
});
