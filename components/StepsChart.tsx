import React, { useRef, useEffect, useState } from 'react';
import { 
  View, 
  Animated, 
  StyleSheet, 
  Dimensions,
  ScrollView,
  TouchableOpacity 
} from 'react-native';
import { Card } from 'react-native-elements';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedText } from './ThemedText';
import { useColorScheme } from '@/hooks/useColorScheme';

const { width: screenWidth } = Dimensions.get('window');
const chartWidth = screenWidth - 40; // 20px margin each side
const barWidth = 32;
const barSpacing = 8;

interface StepsData {
  date: string;
  steps: number;
}


export default function StepsChart({ data }: { data: StepsData[] }) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  
  // 动画值
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const barAnimations = useRef(data.map(() => new Animated.Value(0))).current;
  
  const maxSteps = Math.max(...data.map(d => d.steps));
  
  useEffect(() => {
    // 入场动画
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
    
    // 柱状图动画 - 所有数据都有动画
    setTimeout(() => {
      const animations = data.map((_, index) => 
        Animated.timing(barAnimations[index], {
          toValue: 1,
          duration: 800,
          delay: (index % 21) * 50, // 错开动画时间
          useNativeDriver: false,
        })
      );
      
      Animated.parallel(animations).start();
    }, 300);
  }, []);
  
  // 不再需要滑动手势处理函数
  
  const renderBar = (item: StepsData, index: number) => {
    const heightPercent = item.steps / maxSteps;
    const maxHeight = 120;
    const barHeight = maxHeight * heightPercent;
    
    return (
      <View key={item.date} style={styles.barContainer}>
        {/* 柱状图 */}
        <View style={styles.barWrapper}>
          <Animated.View
            style={[
              styles.barBackground,
              { 
                height: maxHeight,
                backgroundColor: isDark ? '#4A5568' : '#E2E8F0' 
              }
            ]}
          />
          <Animated.View
            style={[
              styles.bar,
              {
                height: barAnimations[index].interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, barHeight],
                }),
                transform: [
                  {
                    translateY: barAnimations[index].interpolate({
                      inputRange: [0, 1],
                      outputRange: [barHeight, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <LinearGradient
              colors={['#8b5cf6', '#a855f7', '#c084fc']}
              style={StyleSheet.absoluteFillObject}
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: 1 }}
            />
          </Animated.View>
          
          {/* 数值显示 */}
          <Animated.View
            style={[
              styles.valueContainer,
              {
                opacity: barAnimations[index],
                transform: [
                  {
                    translateY: barAnimations[index].interpolate({
                      inputRange: [0, 1],
                      outputRange: [10, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <ThemedText style={[styles.stepValue, { color: isDark ? '#fff' : '#333' }]}>
              {item.steps > 1000 ? `${(item.steps / 1000).toFixed(1)}K` : item.steps}
            </ThemedText>
          </Animated.View>
        </View>
        
        {/* 日期标签 */}
        <ThemedText style={[styles.dateLabel, { color: isDark ? '#A0AEC0' : '#718096' }]}>
          {item.date}
        </ThemedText>
      </View>
    );
  };
  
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
        {/* 标题区域 - 简化版 */}
        <View style={styles.header}>
          <View style={styles.titleContainer}>
            <LinearGradient
              colors={['#8b5cf6', '#a855f7']}
              style={styles.iconBackground}
            >
              <Ionicons name="footsteps-outline" size={20} color="white" />
            </LinearGradient>
            <ThemedText style={[styles.title, { color: isDark ? '#fff' : '#333' }]}>
              步数统计
            </ThemedText>
          </View>
        </View>
        
        {/* 图表区域 - 可滑动 */}
        <View style={styles.chartContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.barsContainer}
            decelerationRate="fast"
            snapToInterval={barWidth + barSpacing}
            snapToAlignment="start"
          >
            {data.map((item, index) => renderBar(item, index))}
          </ScrollView>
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
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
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
  },
  navContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  navButton: {
    padding: 4,
  },
  navText: {
    fontSize: 12,
    marginHorizontal: 8,
    fontWeight: '500',
  },
  chartContainer: {
    marginVertical: 10,
    paddingTop: 10, // 进一步增加顶部内边距，确保数字完整显示
  },
  barsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    paddingHorizontal: 10,
    paddingVertical: 10, // 增加垂直内边距
  },
  barContainer: {
    alignItems: 'center',
    marginHorizontal: 4,
  },
  barWrapper: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    position: 'relative',
    marginBottom: 8,
  },
  barBackground: {
    width: barWidth,
    borderRadius: 4,
    position: 'absolute',
    bottom: 0,
    opacity: 0.2,
  },
  bar: {
    width: barWidth,
    borderRadius: 4,
    overflow: 'hidden',
  },
  valueContainer: {
    position: 'absolute',
    top: -20, // 进一步增加向上的空间，确保数字完全可见
    alignItems: 'center',
    minHeight: 50, // 增加显示空间高度
    width: '100%', // 确保容器宽度充足
  },
  stepValue: {
    fontSize: 11,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  dateLabel: {
    fontSize: 10,
    fontWeight: '500',
  },
});