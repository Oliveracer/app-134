import React, { useState } from 'react';
import { Modal, StyleSheet, Platform } from 'react-native';
import HomePage from './HomePage';
import CreatePostPage from './CreatePostPage';
import PostDetailPage from './PostDetailPage';
import ProfilePage from './ProfilePage';
import EditProfilePage from './EditProfilePage';

// 页面类型
type PageType = 'home' | 'createPost' | 'postDetail' | 'profile' | 'editProfile';

interface CommunityContainerProps {
  initialPage?: PageType;
}

export default function CommunityContainer({ initialPage = 'home' }: CommunityContainerProps) {
  const [currentPage, setCurrentPage] = useState<PageType>(initialPage);
  const [selectedPost, setSelectedPost] = useState<any>(null);
  const [selectedUser, setSelectedUser] = useState<any>(null);

  // 页面导航处理
  const navigateTo = (page: PageType, data?: any) => {
    if (page === 'postDetail') {
      setSelectedPost(data);
    } else if (page === 'profile') {
      setSelectedUser(data);
    }
    setCurrentPage(page);
  };

  const goBack = () => {
    setCurrentPage('home');
    setSelectedPost(null);
    setSelectedUser(null);
  };

  // 发布帖子处理
  const handlePublishPost = (content: string, images: string[], video?: string) => {
    console.log('发布帖子:', { content, images, video });
    // TODO: 调用API发布帖子
    goBack();
  };

  // 保存个人资料处理
  const handleSaveProfile = (data: any) => {
    console.log('保存个人资料:', data);
    // TODO: 调用API保存资料
    goBack();
  };

  // 渲染当前页面
  const renderCurrentPage = () => {
    switch (currentPage) {
      case 'home':
        return (
          <HomePage
            onPostPress={(post) => navigateTo('postDetail', post)}
            onCreatePost={() => navigateTo('createPost')}
            onUserPress={(userId) => navigateTo('profile', userId)}
          />
        );

      case 'createPost':
        return (
          <CreatePostPage
            onClose={goBack}
            onPublish={handlePublishPost}
          />
        );

      case 'postDetail':
        return (
          <PostDetailPage
            post={selectedPost}
            onClose={goBack}
            onUserPress={(userId) => navigateTo('profile', userId)}
          />
        );

      case 'profile':
        return (
          <ProfilePage
            user={selectedUser}
            onClose={goBack}
            onEditProfile={() => navigateTo('editProfile')}
            onPostPress={(post) => navigateTo('postDetail', post)}
          />
        );

      case 'editProfile':
        return (
          <EditProfilePage
            initialData={selectedUser}
            onClose={goBack}
            onSave={handleSaveProfile}
          />
        );

      default:
        return (
          <HomePage
            onPostPress={(post) => navigateTo('postDetail', post)}
            onCreatePost={() => navigateTo('createPost')}
            onUserPress={(userId) => navigateTo('profile', userId)}
          />
        );
    }
  };

  // 如果是首页，直接渲染
  if (currentPage === 'home') {
    return renderCurrentPage();
  }

  // 其他页面使用Modal展示
  return (
    <>
      <HomePage
        onPostPress={(post) => navigateTo('postDetail', post)}
        onCreatePost={() => navigateTo('createPost')}
        onUserPress={(userId) => navigateTo('profile', userId)}
      />
      <Modal
        visible={currentPage !== 'home'}
        animationType="slide"
        presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'}
        onRequestClose={goBack}
      >
        {renderCurrentPage()}
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
