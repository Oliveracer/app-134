import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface SquarePageProps {
  onPageChange?: (page: 'square' | 'page3') => void;
}

interface SquareData {
  posts: Array<{
    id: string;
    title: string;
    content: string;
    author: string;
    timestamp: string;
    likes: number;
    comments: number;
  }>;
}

const SquarePage: React.FC<SquarePageProps> = ({ onPageChange }) => {
  const [currentPage, setCurrentPage] = useState<'square' | 'page3'>('square');
  const [loading, setLoading] = useState(false);
  const [squareData, setSquareData] = useState<SquareData | null>(null);
  const [buttonPressed, setButtonPressed] = useState(false);
  
  // 页面切换动画
  const slideAnim = new Animated.Value(0);
  const scaleAnim = new Animated.Value(1);

  useEffect(() => {
    loadSquareData();
  }, []);

  const loadSquareData = async () => {
    try {
      setLoading(true);
      const response = await fetch('http://localhost:3001/api/square/data');
      const result = await response.json();
      if (result.success) {
        setSquareData(result.data);
      }
    } catch (error) {
      console.error('Failed to load square data:', error);
      Alert.alert('错误', '加载数据失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handlePageSwitch = async () => {
    // 按钮点击反馈动画
    setButtonPressed(true);
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      })
    ]).start(() => setButtonPressed(false));

    const newPage = currentPage === 'square' ? 'page3' : 'square';
    
    // 页面切换动画
    Animated.timing(slideAnim, {
      toValue: newPage === 'square' ? 0 : 1,
      duration: 300,
      useNativeDriver: true,
    }).start();

    setCurrentPage(newPage);
    onPageChange?.(newPage);

    // 保存页面状态到后端
    try {
      await fetch('http://localhost:3001/api/square/page-state', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: 'user123', // 实际应用中应该使用真实用户ID
          currentPage: newPage,
        }),
      });

      // 记录用户交互
      await fetch('http://localhost:3001/api/square/interaction', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: 'user123',
          action: 'page_switch',
          fromPage: currentPage,
          toPage: newPage,
        }),
      });
    } catch (error) {
      console.error('Failed to save page state:', error);
    }
  };

  const renderSquarePage = () => (
    <View style={styles.pageContainer}>
      <Text style={styles.pageTitle}>广场</Text>
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>加载中...</Text>
        </View>
      ) : (
        <View style={styles.contentContainer}>
          {squareData?.posts.map((post) => (
            <View key={post.id} style={styles.postCard}>
              <Text style={styles.postTitle}>{post.title}</Text>
              <Text style={styles.postContent}>{post.content}</Text>
              <View style={styles.postMeta}>
                <Text style={styles.postAuthor}>作者: {post.author}</Text>
                <View style={styles.postStats}>
                  <Text style={styles.statText}>👍 {post.likes}</Text>
                  <Text style={styles.statText}>💬 {post.comments}</Text>
                </View>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );

  const renderPage3 = () => (
    <View style={styles.pageContainer}>
      <Text style={styles.pageTitle}>Page 3</Text>
      <View style={styles.rectangle5227}>
        <Text style={styles.rectangleText}>Rectangle 5227</Text>
      </View>
      <View style={styles.group1000006679}>
        <Text style={styles.groupText}>Group 1000006679</Text>
        <View style={styles.groupContent}>
          <Text style={styles.contentText}>这里是Group 1000006679的内容区域</Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Home_icon_13 切换按钮 */}
      <Animated.View style={[styles.switchButtonContainer, { transform: [{ scale: scaleAnim }] }]}>
        <TouchableOpacity
          style={[styles.switchButton, buttonPressed && styles.switchButtonPressed]}
          onPress={handlePageSwitch}
          activeOpacity={0.8}
        >
          <Ionicons 
            name="home-outline" 
            size={24} 
            color={buttonPressed ? "#005BB5" : "#007AFF"} 
          />
          <Text style={[styles.switchButtonText, buttonPressed && styles.switchButtonTextPressed]}>
            切换到{currentPage === 'square' ? 'Page3' : '广场'}
          </Text>
        </TouchableOpacity>
      </Animated.View>

      {/* 页面内容区域 */}
      <Animated.View 
        style={[
          styles.pageContent,
          {
            transform: [{
              translateX: slideAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0, -100],
              })
            }]
          }
        ]}
      >
        {currentPage === 'square' ? renderSquarePage() : renderPage3()}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  switchButtonContainer: {
    padding: 16,
    alignItems: 'center',
  },
  switchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  switchButtonPressed: {
    backgroundColor: '#f0f8ff',
  },
  switchButtonText: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
  },
  switchButtonTextPressed: {
    color: '#005BB5',
  },
  pageContent: {
    flex: 1,
  },
  pageContainer: {
    flex: 1,
    padding: 16,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  contentContainer: {
    flex: 1,
  },
  postCard: {
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 12,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  postTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  postContent: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
    lineHeight: 20,
  },
  postMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  postAuthor: {
    fontSize: 12,
    color: '#999',
  },
  postStats: {
    flexDirection: 'row',
    gap: 12,
  },
  statText: {
    fontSize: 12,
    color: '#666',
  },
  rectangle5227: {
    backgroundColor: '#e3f2fd',
    padding: 20,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#2196f3',
  },
  rectangleText: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#1976d2',
  },
  group1000006679: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  groupText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    color: '#333',
  },
  groupContent: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 8,
  },
  contentText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
});

export default SquarePage;