import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  StyleSheet, 
  ScrollView, 
  View, 
  Animated, 
  RefreshControl, 
  TouchableOpacity,
  Platform
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Card } from 'react-native-elements';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import HealthDataCard from '@/components/HealthDataCard';
import TodayStepsCard from '@/components/TodayStepsCard';
import SleepChart from '@/components/SleepChart';
import HeartRateChart from '@/components/HeartRateChart';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useWallet } from '@/contexts/WalletContext';
import { ToastManager } from '../../utils/toast';
import { PAGE_TITLES, TITLE_HEIGHT_CONFIG } from '@/constants/Titles';
import { getScrollViewProps } from '@/utils/platformStyles';

// 模拟健康数据
const HEALTH_DATA = {
  basic: {
    age: 28, // 岁
    height: 175, // cm
    weight: 68.5, // kg
    todaySteps: 8542
  },
  steps: {
    // 最近30天的步数数据，增加起伏变化
    data: [
      { date: '12-08', steps: 3200 },
      { date: '12-09', steps: 8900 },
      { date: '12-10', steps: 12400 },
      { date: '12-11', steps: 6700 },
      { date: '12-12', steps: 10800 },
      { date: '12-13', steps: 4500 },
      { date: '12-14', steps: 13600 },
      { date: '12-15', steps: 9200 },
      { date: '12-16', steps: 5800 },
      { date: '12-17', steps: 11300 },
      { date: '12-18', steps: 6800 },
      { date: '12-19', steps: 14200 },
      { date: '12-20', steps: 7600 },
      { date: '12-21', steps: 10400 },
      { date: '12-22', steps: 3900 },
      { date: '12-23', steps: 12300 },
      { date: '12-24', steps: 5600 },
      { date: '12-25', steps: 8200 },
      { date: '12-26', steps: 15800 },
      { date: '12-27', steps: 11200 },
      { date: '12-28', steps: 4400 },
      { date: '12-29', steps: 8800 },
      { date: '12-30', steps: 13100 },
      { date: '12-31', steps: 6900 },
      { date: '01-01', steps: 2200 },
      { date: '01-02', steps: 9600 },
      { date: '01-03', steps: 14800 },
      { date: '01-04', steps: 8400 },
      { date: '01-05', steps: 12900 },
      { date: '01-06', steps: 7800 }
    ]
  },
  sleep: {
    // 过去24小时睡眠数据 (分钟) - 正常成年人数值
    deepSleep: 105,    // 1小时45分深睡眠 (约20-25%)
    lightSleep: 330,   // 5小时30分浅睡眠 (约70-75%)
    awake: 25,         // 25分钟清醒 (约5%)
    total: 460         // 7小时40分总睡眠
  },
  heartRate: {
    // 最近48小时心率数据（每2小时一个数据点），增加起伏变化
    data: [
      { date: '00:00', rate: 58 },
      { date: '02:00', rate: 53 },
      { date: '04:00', rate: 54 },
      { date: '06:00', rate: 62 },
      { date: '08:00', rate: 72 },
      { date: '10:00', rate: 78 },
      { date: '12:00', rate: 85 },
      { date: '14:00', rate: 95 },
      { date: '16:00', rate: 110 },
      { date: '18:00', rate: 83 },
      { date: '20:00', rate: 75 },
      { date: '22:00', rate: 67 },
      { date: '00:00', rate: 56 },
      { date: '02:00', rate: 51 },
      { date: '04:00', rate: 49 },
      { date: '06:00', rate: 58 },
      { date: '08:00', rate: 68 },
      { date: '10:00', rate: 74 },
      { date: '12:00', rate: 82 },
      { date: '14:00', rate: 88 },
      { date: '16:00', rate: 105 },
      { date: '18:00', rate: 90 },
      { date: '20:00', rate: 77 },
      { date: '22:00', rate: 72 }
    ]
  }
};

export default function DataScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { walletConnected, setWalletConnected } = useWallet();
  const [refreshing, setRefreshing] = useState(false);
  const [animationTrigger, setAnimationTrigger] = useState(0);
  const [uploading, setUploading] = useState(false);
  
  // 动画
  const scrollY = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  
  // 基础数据动画
  const healthDataAnimations = useRef([
    new Animated.Value(0), // 年龄
    new Animated.Value(0), // 身高
    new Animated.Value(0), // 体重
  ]).current;
  
  const healthDataScales = useRef([
    new Animated.Value(0.8),
    new Animated.Value(0.8),
    new Animated.Value(0.8),
  ]).current;
  
  const healthDataGlows = useRef([
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]).current;
  
  // 数据索引已移除，心率图支持滑动
  
  // 下拉刷新
  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    // 模拟数据刷新
    setTimeout(() => {
      setRefreshing(false);
      ToastManager.success({
        title: '🔄 数据已更新',
        message: '健康数据已同步',
        duration: 2000,
      });
    }, 1500);
  }, []);
  
  // 页面加载动画
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
    
    // 基础数据动画 - 错开显示
    setTimeout(() => {
      // 分开处理非native动画
      const fadeAnimations = healthDataAnimations.map((anim, index) => 
        Animated.timing(anim, {
          toValue: 1,
          duration: 600,
          delay: index * 150,
          useNativeDriver: false,
        })
      );
      
      // 分开处理scale动画 - 也使用JS驱动器以避免冲突
      const scaleAnimations = healthDataScales.map((scale, index) => 
        Animated.timing(scale, {
          toValue: 1,
          duration: 600,
          delay: index * 150 + 300,
          useNativeDriver: false,
        })
      );
      
      // 发光效果循环
      const glowAnimations = healthDataGlows.map((glow, index) => 
        Animated.loop(
          Animated.sequence([
            Animated.timing(glow, {
              toValue: 1,
              duration: 2000 + index * 200,
              useNativeDriver: false,
            }),
            Animated.timing(glow, {
              toValue: 0,
              duration: 2000 + index * 200,
              useNativeDriver: false,
            }),
          ])
        )
      );
      
      // 分别启动动画
      Animated.parallel(fadeAnimations).start();
      Animated.parallel(scaleAnimations).start();
      Animated.parallel(glowAnimations).start();
    }, 800);
  }, []);
  
  // 页面聚焦时触发动画（移除自动刷新）
  useFocusEffect(
    useCallback(() => {
      // 触发动画重新执行
      setAnimationTrigger(prev => prev + 1);
    }, [])
  );
  

  // 上传数据
  const uploadData = () => {
    setUploading(true);
    ToastManager.info({
      title: '📤 上传中...',
      message: '正在上传健康数据',
      duration: 3000,
    });
    
    setTimeout(() => {
      setUploading(false);
      ToastManager.success({
        title: '✅ 上传成功',
        message: '健康数据已成功上传',
        duration: 2000,
      });
    }, 3000);
  };
  
  // 如果钱包未连接，显示连接提示
  if (!walletConnected) {
    return (
      <ThemedView style={styles.container}>
        {/* 顶部渐变Header */}
        <LinearGradient
          colors={isDark ? ['#2d1b69', '#5b21b6', '#7c3aed'] : ['#ffffff', '#ffffff', '#ffffff']}
          style={styles.header}
        />
        
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* 健康数据标题 - 与首页样式一致 */}
          <View style={styles.dataTitleSection}>
            <View style={styles.dataTitleContainer}>
              <Ionicons name="fitness-outline" size={20} color="#8b5cf6" />
              <ThemedText style={[styles.sectionTitle, { color: isDark ? '#fff' : '#333' }]}>
                健康数据
              </ThemedText>
            </View>
          </View>
          
          <Animated.View
            style={[
              styles.promptContainer,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <Card containerStyle={[styles.promptCard, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
              <View style={styles.promptContent}>
                <Ionicons name="hardware-chip-outline" size={80} color="#8b5cf6" />
                <ThemedText style={[styles.promptTitle, { color: isDark ? '#fff' : '#333' }]}>
                  未连接硬件钱包
                </ThemedText>
                <ThemedText style={[styles.promptDescription, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                  需要连接硬件钱包{'\n'}以查看您的健康数据
                </ThemedText>
                
                {/* <View style={[styles.tipContainer, { backgroundColor: isDark ? '#4A5568' : '#F7FAFC' }]}>
                  <Ionicons name="information-circle" size={20} color="#8b5cf6" />
                  <ThemedText style={[styles.tipText, { color: isDark ? '#CBD5E0' : '#718096' }]}>
                    
                  </ThemedText>
                </View> */}
              </View>
            </Card>
          </Animated.View>
        </ScrollView>
      </ThemedView>
    );
  }
  
  return (
    <ThemedView style={styles.container}>
      {/* 顶部渐变Header */}
      <View style={styles.headerContainer}>
        <LinearGradient
          colors={isDark ? ['#2d1b69', '#5b21b6', '#7c3aed'] : ['#ffffff', '#ffffff', '#ffffff']}
          style={styles.header}
        />
      </View>
      
      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        {...getScrollViewProps()}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={isDark ? '#8b5cf6' : '#6b21a8'}
            colors={['#8b5cf6', '#9b6cf6', '#ab7cf6']}
            progressBackgroundColor="#f7f7f7"
          />
        }
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
      >
        {/* 健康数据标题 - 与首页样式一致 */}
        <View style={styles.dataTitleSection}>
          <View style={styles.dataTitleContainer}>
            <Ionicons name="fitness-outline" size={20} color="#8b5cf6" />
            <ThemedText style={[styles.sectionTitle, { color: isDark ? '#fff' : '#333' }]}>
              健康数据
            </ThemedText>
          </View>
        </View>
        
        <Animated.View
          style={[
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {/* 健康数据卡片 */}
          <Card containerStyle={[styles.healthDataCard, { backgroundColor: isDark ? '#2D3748' : '#fff' }]}>
            <View style={styles.healthDataHeader}>
              <View style={styles.healthDataTitleContainer}>
                <LinearGradient
                  colors={['#10b981', '#047857']}
                  style={styles.healthIconBackground}
                >
                  <Ionicons name="medical-outline" size={20} color="white" />
                </LinearGradient>
                <ThemedText style={[styles.healthDataTitle, { color: isDark ? '#fff' : '#333' }]}>
                  基础数据
                </ThemedText>
              </View>
            </View>
            
            <View style={styles.healthDataGrid}>
              <View style={styles.healthDataRow}>
                {/* 年龄 */}
                <Animated.View 
                  style={[
                    styles.healthDataItem,
                    {
                      opacity: healthDataAnimations[0],
                      transform: [
                        { scale: healthDataScales[0] },
                        {
                          translateY: healthDataAnimations[0].interpolate({
                            inputRange: [0, 1],
                            outputRange: [20, 0],
                          }),
                        },
                      ],
                    }
                  ]}
                >
                  <Animated.View
                    style={[
                      styles.healthIconContainer,
                      {
                        shadowOpacity: healthDataGlows[0].interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.2, 0.6],
                        }),
                        shadowColor: '#8b5cf6',
                      }
                    ]}
                  >
                    <Ionicons name="person-outline" size={18} color="#8b5cf6" />
                  </Animated.View>
                  <ThemedText style={[styles.healthDataLabel, { color: isDark ? '#A0AEC0' : '#718096' }]}>年龄</ThemedText>
                  <ThemedText style={[styles.healthDataValue, { color: isDark ? '#fff' : '#333' }]}>{HEALTH_DATA.basic.age} 岁</ThemedText>
                </Animated.View>
                
                {/* 身高 */}
                <Animated.View 
                  style={[
                    styles.healthDataItem,
                    {
                      opacity: healthDataAnimations[1],
                      transform: [
                        { scale: healthDataScales[1] },
                        {
                          translateY: healthDataAnimations[1].interpolate({
                            inputRange: [0, 1],
                            outputRange: [20, 0],
                          }),
                        },
                      ],
                    }
                  ]}
                >
                  <Animated.View
                    style={[
                      styles.healthIconContainer,
                      {
                        shadowOpacity: healthDataGlows[1].interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.2, 0.6],
                        }),
                        shadowColor: '#3b82f6',
                      }
                    ]}
                  >
                    <Ionicons name="resize-outline" size={18} color="#3b82f6" />
                  </Animated.View>
                  <ThemedText style={[styles.healthDataLabel, { color: isDark ? '#A0AEC0' : '#718096' }]}>身高</ThemedText>
                  <ThemedText style={[styles.healthDataValue, { color: isDark ? '#fff' : '#333' }]}>{HEALTH_DATA.basic.height} cm</ThemedText>
                </Animated.View>
                
                {/* 体重 */}
                <Animated.View 
                  style={[
                    styles.healthDataItem,
                    {
                      opacity: healthDataAnimations[2],
                      transform: [
                        { scale: healthDataScales[2] },
                        {
                          translateY: healthDataAnimations[2].interpolate({
                            inputRange: [0, 1],
                            outputRange: [20, 0],
                          }),
                        },
                      ],
                    }
                  ]}
                >
                  <Animated.View
                    style={[
                      styles.healthIconContainer,
                      {
                        shadowOpacity: healthDataGlows[2].interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.2, 0.6],
                        }),
                        shadowColor: '#10b981',
                      }
                    ]}
                  >
                    <Ionicons name="scale-outline" size={18} color="#10b981" />
                  </Animated.View>
                  <ThemedText style={[styles.healthDataLabel, { color: isDark ? '#A0AEC0' : '#718096' }]}>体重</ThemedText>
                  <ThemedText style={[styles.healthDataValue, { color: isDark ? '#fff' : '#333' }]}>{HEALTH_DATA.basic.weight} kg</ThemedText>
                </Animated.View>
              </View>
            </View>
            
            {/* 更新时间 */}
            <View style={styles.updateTimeContainer}>
              <ThemedText style={[styles.updateTime, { color: isDark ? '#718096' : '#A0AEC0' }]}>
                *上次更新时间为 2025-8-8 17:30
              </ThemedText>
            </View>
          </Card>

          {/* 今日步数卡片 */}
          <TodayStepsCard
            key={animationTrigger}
            steps={HEALTH_DATA.basic.todaySteps}
          />

          {/* 睡眠结构图表 */}
          <SleepChart data={HEALTH_DATA.sleep} />

          {/* 心率变化图表 */}
          <HeartRateChart
            data={HEALTH_DATA.heartRate.data}
          />

          {/* 上传数据按钮 */}
          <View style={styles.uploadButtonContainer}>
            <TouchableOpacity
              style={[styles.uploadButton, { backgroundColor: '#8b5cf6' }]}
              onPress={uploadData}
              disabled={uploading}
              activeOpacity={0.8}
            >
              {uploading ? (
                <View style={styles.loadingContainer}>
                  <ThemedText style={styles.uploadButtonText}>上传中...</ThemedText>
                </View>
              ) : (
                <>
                  <Ionicons name="cloud-upload-outline" size={16} color="white" style={{ marginRight: 6 }} />
                  <ThemedText style={styles.uploadButtonText}>
                    上传数据
                  </ThemedText>
                </>
              )}
            </TouchableOpacity>
          </View>
        </Animated.View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  header: {
    ...TITLE_HEIGHT_CONFIG,
  },
  content: {
    flex: 1,
    backgroundColor: 'transparent',
    paddingTop: 60,
  },
  dataTitleSection: {
    marginTop: Platform.OS === 'ios' ? 15 : 5,  // 与Life Wallet保持一致
    marginBottom: 15,
    marginHorizontal: 20,
  },
  dataTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  promptContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
  },
  promptCard: {
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    paddingVertical: 40,
  },
  promptContent: {
    alignItems: 'center',
  },
  promptTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 15,
    textAlign: 'center',
  },
  promptDescription: {
    fontSize: 16,
    lineHeight: 40,
    textAlign: 'center',
    marginBottom: 30,
  },
  tipContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 20,
    gap: 10,
  },
  tipText: {
    fontSize: 14,
    fontWeight: '500',
  },
  healthDataCard: {
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    marginHorizontal: 20,
    marginVertical: 10,
    paddingVertical: 16,
  },
  healthDataHeader: {
    marginBottom: 16,
  },
  healthDataTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  healthIconBackground: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  healthDataTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  healthDataGrid: {
    marginTop: 8,
  },
  healthDataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  healthDataItem: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 8,
  },
  healthIconContainer: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 4,
    elevation: 3,
  },
  healthDataLabel: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 4,
    marginBottom: 2,
    textAlign: 'center',
  },
  healthDataValue: {
    fontSize: 13,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  updateTimeContainer: {
    alignItems: 'flex-end',
    marginTop: 12,
  },
  updateTime: {
    fontSize: 10,
    fontWeight: '400',
    fontStyle: 'italic',
  },
  uploadButtonContainer: {
    alignItems: 'flex-end',
    marginHorizontal: 20,
    marginTop: 0, // 减少顶部间距，向上移动
    marginBottom: 30, // 恢复正常底部间距
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    shadowColor: '#8b5cf6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  uploadButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
});