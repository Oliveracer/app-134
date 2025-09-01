import React, { useRef, useEffect } from 'react';
import { 
  View, 
  Animated, 
  StyleSheet, 
  Dimensions,
  ScrollView,
} from 'react-native';
import { Card } from 'react-native-elements';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedText } from './ThemedText';
import { useColorScheme } from '@/hooks/useColorScheme';

const { width: screenWidth } = Dimensions.get('window');
const barWidth = 28;
const barSpacing = 12;
const chartHeight = 140;

interface StepsData {
  date: string;
  steps: number;
}

interface AnimatedStepsChartProps {
  data: StepsData[];
}

export default function AnimatedStepsChart({ data }: AnimatedStepsChartProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  
  // 动画值
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const barAnimations = useRef(data.map(() => ({
    height: new Animated.Value(0),
    glow: new Animated.Value(0),
    bounce: new Animated.Value(1),
  }))).current;
  
  const maxSteps = Math.max(...data.map(d => d.steps));
  
  useEffect(() => {
    // 入场动画
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 80,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
    
    // 柱状图动画 - 错开时间，添加弹跳效果
    setTimeout(() => {
      const animations = data.map((_, index) => {
        return Animated.sequence([
          // 高度动画
          Animated.timing(barAnimations[index].height, {
            toValue: 1,
            duration: 1200,
            delay: index * 100,
            useNativeDriver: false,
          }),
          // 弹跳效果
          Animated.spring(barAnimations[index].bounce, {
            toValue: 1.1,
            tension: 300,
            friction: 5,
            useNativeDriver: false,
          }),
          Animated.spring(barAnimations[index].bounce, {
            toValue: 1,
            tension: 300,
            friction: 8,
            useNativeDriver: false,
          }),
        ]);
      });
      
      // 发光效果动画
      const glowAnimations = data.map((_, index) => 
        Animated.loop(
          Animated.sequence([
            Animated.timing(barAnimations[index].glow, {
              toValue: 1,
              duration: 2000,
              delay: index * 200,
              useNativeDriver: false,
            }),
            Animated.timing(barAnimations[index].glow, {
              toValue: 0,
              duration: 2000,
              useNativeDriver: false,
            }),
          ])
        )
      );
      
      Animated.parallel([...animations, ...glowAnimations]).start();
    }, 500);
  }, []);
  
  const renderAnimatedBar = (item: StepsData, index: number) => {
    const heightPercent = item.steps / maxSteps;
    const barHeight = chartHeight * heightPercent;
    
    return (
      <View key={item.date} style={styles.barContainer}>
        {/* 柱状图 */}
        <View style={styles.barWrapper}>
          {/* 背景柱 */}
          <View
            style={[
              styles.barBackground,
              { 
                height: chartHeight,
                backgroundColor: isDark ? '#4A5568' : '#E2E8F0',
              }
            ]}
          />
          
          {/* 主柱 - 带渐变和发光效果 */}
          <Animated.View
            style={[
              styles.animatedBar,
              {
                height: barAnimations[index].height.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, barHeight],
                }),
                transform: [{
                  scaleY: barAnimations[index].bounce,
                }],
              },
            ]}
          >
            <LinearGradient
              colors={['#8b5cf6', '#a855f7', '#c084fc']}
              style={StyleSheet.absoluteFillObject}
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: 1 }}
            />
            
            {/* 发光边框 */}
            <Animated.View
              style={[
                StyleSheet.absoluteFillObject,
                {
                  borderWidth: barAnimations[index].glow.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, 2],
                  }),
                  borderColor: barAnimations[index].glow.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['transparent', '#a855f7'],
                  }),
                  borderRadius: 6,
                  shadowOpacity: barAnimations[index].glow.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, 0.8],
                  }),
                  shadowColor: '#8b5cf6',
                  shadowRadius: 8,
                  shadowOffset: { width: 0, height: 0 },
                }
              ]}
            />
          </Animated.View>
          
          {/* 数值显示 - 带呼吸效果 */}
          <Animated.View
            style={[
              styles.valueContainer,
              {
                opacity: barAnimations[index].height,
                transform: [
                  {
                    translateY: barAnimations[index].height.interpolate({
                      inputRange: [0, 1],
                      outputRange: [20, 0],
                    }),
                  },
                  {
                    scale: barAnimations[index].glow.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 1.1],
                    }),
                  },
                ],
              },
            ]}
          >
            <View style={styles.valueBubble}>
              <LinearGradient
                colors={isDark ? ['#4A5568', '#2D3748'] : ['#fff', '#f7fafc']}
                style={StyleSheet.absoluteFillObject}
              />
              <ThemedText style={[styles.stepValue, { color: isDark ? '#fff' : '#333' }]}>
                {item.steps > 1000 ? `${(item.steps / 1000).toFixed(1)}K` : item.steps}
              </ThemedText>
            </View>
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
        {/* 标题区域 */}
        <View style={styles.header}>
          <View style={styles.titleContainer}>
            <LinearGradient
              colors={['#8b5cf6', '#a855f7']}
              style={styles.iconBackground}
            >
              <Ionicons name="footsteps-outline" size={22} color="white" />
            </LinearGradient>
            <ThemedText style={[styles.title, { color: isDark ? '#fff' : '#333' }]}>
              步数统计
            </ThemedText>
            <View style={styles.sparkle}>
              <Ionicons name="sparkles" size={16} color="#fbbf24" />
            </View>
          </View>
        </View>
        
        {/* 图表区域 */}
        <View style={styles.chartContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.barsContainer}
            decelerationRate="fast"
            snapToInterval={barWidth + barSpacing}
            snapToAlignment="start"
          >
            {data.map((item, index) => renderAnimatedBar(item, index))}
          </ScrollView>
        </View>
        
        {/* 统计摘要 */}
        <View style={styles.summaryContainer}>
          <View style={[styles.summaryItem, { borderColor: isDark ? '#4A5568' : '#E2E8F0' }]}>
            <Ionicons name="trending-up" size={16} color="#10b981" />
            <ThemedText style={[styles.summaryLabel, { color: isDark ? '#A0AEC0' : '#718096' }]}>
              最高
            </ThemedText>
            <ThemedText style={[styles.summaryValue, { color: isDark ? '#fff' : '#333' }]}>
              {Math.max(...data.map(d => d.steps)).toLocaleString()}
            </ThemedText>
          </View>
          
          <View style={[styles.summaryItem, { borderColor: isDark ? '#4A5568' : '#E2E8F0' }]}>
            <Ionicons name="analytics" size={16} color="#3b82f6" />
            <ThemedText style={[styles.summaryLabel, { color: isDark ? '#A0AEC0' : '#718096' }]}>
              平均
            </ThemedText>
            <ThemedText style={[styles.summaryValue, { color: isDark ? '#fff' : '#333' }]}>
              {Math.round(data.reduce((sum, d) => sum + d.steps, 0) / data.length).toLocaleString()}
            </ThemedText>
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
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 8,
    marginHorizontal: 20,
    marginVertical: 10,
    paddingVertical: 24,
  },
  header: {
    marginBottom: 20,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBackground: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    shadowColor: '#8b5cf6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    flex: 1,
  },
  sparkle: {
    marginLeft: 8,
  },
  chartContainer: {
    marginVertical: 20,
    height: chartHeight + 80,
  },
  barsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  barContainer: {
    alignItems: 'center',
    marginHorizontal: barSpacing / 2,
  },
  barWrapper: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    position: 'relative',
    marginBottom: 12,
  },
  barBackground: {
    width: barWidth,
    borderRadius: 6,
    position: 'absolute',
    bottom: 0,
    opacity: 0.15,
  },
  animatedBar: {
    width: barWidth,
    borderRadius: 6,
    overflow: 'hidden',
    minHeight: 4,
  },
  valueContainer: {
    position: 'absolute',
    top: -50,
    alignItems: 'center',
    zIndex: 10,
  },
  valueBubble: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
    overflow: 'hidden',
  },
  stepValue: {
    fontSize: 12,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  dateLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(139, 92, 246, 0.1)',
  },
  summaryItem: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    minWidth: 80,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 4,
    marginBottom: 2,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
});