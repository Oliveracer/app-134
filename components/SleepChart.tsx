import React, { useRef, useEffect, useState } from 'react';
import { View, Animated, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import { Card } from 'react-native-elements';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedText } from './ThemedText';
import { useColorScheme } from '@/hooks/useColorScheme';

const { width: screenWidth } = Dimensions.get('window');
const chartSize = Math.min(screenWidth - 120, 200);
const radius = chartSize / 2 - 30;
const centerX = chartSize / 2;
const centerY = chartSize / 2;

interface SleepData {
  deepSleep: number;    // 分钟
  lightSleep: number;   // 分钟
  awake: number;        // 分钟
  total: number;        // 分钟
}

// 模拟多日数据
interface DailySleepData {
  date: string;
  data: SleepData;
}

interface SleepChartProps {
  data: SleepData;
}

interface SleepDataItemProps {
  icon: string;
  label: string;
  duration: number;
  color: string;
  isDark: boolean;
  animationDelay: number;
}

function SleepDataItem({ icon, label, duration, color, isDark, animationDelay }: SleepDataItemProps) {
  const [displayDuration, setDisplayDuration] = useState(0);
  
  useEffect(() => {
    // 重置显示时长
    setDisplayDuration(0);
    
    // 数字增长动画
    const timer = setTimeout(() => {
      const startTime = Date.now();
      const animationDuration = 2000;
      
      const animate = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / animationDuration, 1);
        
        // 使用缓动函数
        const easeOutQuart = 1 - Math.pow(1 - progress, 4);
        const currentDuration = Math.floor(duration * easeOutQuart);
        
        setDisplayDuration(currentDuration);
        
        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          setDisplayDuration(duration); // 确保最终值准确
        }
      };
      
      animate();
      
    }, animationDelay);
    
    return () => {
      clearTimeout(timer);
    };
    
  }, [duration, animationDelay]);
  
  // 格式化时间显示
  const formatTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    }
    return `${mins}m`;
  };
  
  return (
    <View style={styles.sleepDataItem}>
      <View style={styles.sleepItemLeft}>
        <LinearGradient
          colors={[color, `${color}CC`]}
          style={styles.sleepIconBackground}
        >
          <Ionicons name={icon as any} size={20} color="white" />
        </LinearGradient>
        <ThemedText style={[styles.sleepLabel, { color: isDark ? '#A0AEC0' : '#718096' }]}>
          {label}
        </ThemedText>
      </View>
      <View style={styles.sleepItemRight}>
        <ThemedText style={[styles.sleepDuration, { color: isDark ? '#fff' : '#333' }]}>
          {formatTime(displayDuration)}
        </ThemedText>
      </View>
    </View>
  );
}

export default function SleepChart({ data }: SleepChartProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  
  // 模拟多日睡眠数据
  const [currentDateIndex, setCurrentDateIndex] = useState(6); // 显示最后一天
  const multiDayData: DailySleepData[] = [
    { date: '08-02', data: { deepSleep: 95, lightSleep: 315, awake: 30, total: 440 } },
    { date: '08-03', data: { deepSleep: 110, lightSleep: 325, awake: 25, total: 460 } },
    { date: '08-04', data: { deepSleep: 100, lightSleep: 340, awake: 20, total: 460 } },
    { date: '08-05', data: { deepSleep: 115, lightSleep: 320, awake: 25, total: 460 } },
    { date: '08-06', data: { deepSleep: 90, lightSleep: 350, awake: 30, total: 470 } },
    { date: '08-07', data: { deepSleep: 105, lightSleep: 335, awake: 20, total: 460 } },
    { date: '08-08', data: data } // 当前数据
  ];
  
  const currentData = multiDayData[currentDateIndex].data;
  
  // 动画值
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  
  // 格式化时间
  const formatTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    }
    return `${mins}m`;
  };
  
  // 上一天/下一天
  const goToPreviousDay = () => {
    if (currentDateIndex > 0) {
      setCurrentDateIndex(currentDateIndex - 1);
    }
  };
  
  const goToNextDay = () => {
    if (currentDateIndex < multiDayData.length - 1) {
      setCurrentDateIndex(currentDateIndex + 1);
    }
  };
  
  
  useEffect(() => {
    // 入场动画
    fadeAnim.setValue(0);
    slideAnim.setValue(50);
    
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, [currentDateIndex]);
  
  return (
    <Animated.View
      style={[
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <Card containerStyle={[
        styles.card, 
        { backgroundColor: isDark ? '#2D3748' : '#fff' }
      ]}>
        {/* 标题区域 */}
        <View style={styles.header}>
          <LinearGradient
            colors={['#3b82f6', '#1d4ed8']}
            style={styles.iconBackground}
          >
            <Ionicons name="bed-outline" size={20} color="white" />
          </LinearGradient>
          <ThemedText style={[styles.title, { color: isDark ? '#fff' : '#333' }]}>
            睡眠结构
          </ThemedText>
          <View style={styles.dateNavigation}>
            <TouchableOpacity
              style={[
                styles.navButton,
                { opacity: currentDateIndex > 0 ? 1 : 0.3 }
              ]}
              onPress={goToPreviousDay}
              disabled={currentDateIndex === 0}
            >
              <Ionicons name="chevron-back" size={18} color={isDark ? '#8b5cf6' : '#6b21a8'} />
            </TouchableOpacity>
            
            <ThemedText style={[styles.dateText, { color: isDark ? '#A0AEC0' : '#718096' }]}>
              {multiDayData[currentDateIndex].date}
            </ThemedText>
            
            <TouchableOpacity
              style={[
                styles.navButton,
                { opacity: currentDateIndex < multiDayData.length - 1 ? 1 : 0.3 }
              ]}
              onPress={goToNextDay}
              disabled={currentDateIndex >= multiDayData.length - 1}
            >
              <Ionicons name="chevron-forward" size={18} color={isDark ? '#8b5cf6' : '#6b21a8'} />
            </TouchableOpacity>
          </View>
        </View>
        
        {/* 睡眠数据可视化 */}
        <View style={styles.chartContainer}>
          {/* 睡眠数据列表 */}
          <View style={styles.sleepDataContainer}>
            <SleepDataItem
              icon="bed"
              label="深睡眠"
              duration={currentData.deepSleep}
              color="#1e40af"
              isDark={isDark}
              animationDelay={0}
            />
            <SleepDataItem
              icon="moon"
              label="浅睡眠"
              duration={currentData.lightSleep}
              color="#3b82f6"
              isDark={isDark}
              animationDelay={300}
            />
            <SleepDataItem
              icon="eye"
              label="夜间清醒"
              duration={currentData.awake}
              color="#f59e0b"
              isDark={isDark}
              animationDelay={600}
            />
          </View>
        </View>
        
      </Card>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    marginHorizontal: 20,
    marginVertical: 10,
    paddingVertical: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  dateNavigation: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  navButton: {
    padding: 4,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '600',
    marginHorizontal: 12,
    minWidth: 40,
    textAlign: 'center',
  },
  iconBackground: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
  },
  chartContainer: {
    marginVertical: 16,
  },
  sleepDataContainer: {
    paddingHorizontal: 20,
  },
  sleepDataItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(139, 92, 246, 0.1)',
  },
  sleepItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  sleepIconBackground: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  sleepLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  sleepItemRight: {
    alignItems: 'flex-end',
  },
  sleepDuration: {
    fontSize: 20,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    letterSpacing: -0.5,
  },
});