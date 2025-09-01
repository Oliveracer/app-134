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
const chartHeight = 120;
const pointRadius = 3; // 更小的点

interface HeartRateData {
  date: string;
  rate: number;
}

interface HeartRateChartProps {
  data: HeartRateData[];
}

export default function HeartRateChart({ data }: HeartRateChartProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  
  // 动画值
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const lineAnimations = useRef(data.map(() => new Animated.Value(0))).current;
  
  // 实时心率状态和动画
  const [currentHeartRate, setCurrentHeartRate] = useState(72);
  const heartRateScale = useRef(new Animated.Value(1)).current;
  
  // 使用所有数据进行滑动显示
  const minRate = Math.min(...data.map(d => d.rate)) - 5;
  const maxRate = Math.max(...data.map(d => d.rate)) + 5;
  const rateRange = maxRate - minRate;
  const pointSpacing = 50; // 点之间的间距
  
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
    
    // 折线动画 - 所有数据点
    setTimeout(() => {
      const animations = data.map((_, index) => 
        Animated.timing(lineAnimations[index], {
          toValue: 1,
          duration: 1000,
          delay: index * 50,
          useNativeDriver: false,
        })
      );
      
      Animated.parallel(animations).start();
    }, 300);

    // 实时心率更新和心跳动画
    const heartRateInterval = setInterval(() => {
      // 在合理范围内变化心率 (65-85)
      const baseRate = 72;
      const variation = Math.random() * 20 - 10; // -10 到 +10
      const newRate = Math.round(Math.max(60, Math.min(90, baseRate + variation)));
      setCurrentHeartRate(newRate);
      
      // 心跳动画 - 快速缩放模拟心脏跳动
      Animated.sequence([
        Animated.timing(heartRateScale, {
          toValue: 1.3,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(heartRateScale, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(heartRateScale, {
          toValue: 1.15,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(heartRateScale, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]).start();
    }, 1000); // 每秒更新一次

    return () => {
      clearInterval(heartRateInterval);
    };
  }, []);
  
  // 计算点的位置
  const getPointPosition = (rate: number, index: number) => {
    const x = index * pointSpacing;
    const y = chartHeight - ((rate - minRate) / rateRange) * chartHeight;
    return { x, y };
  };
  
  // 不再需要手势处理
  
  // 生成折线（细线连接）
  const renderLine = () => {
    const points = data.map((item, index) => getPointPosition(item.rate, index));
    
    return points.map((point, index) => {
      if (index === 0) return null;
      
      const prevPoint = points[index - 1];
      const distance = Math.sqrt(
        Math.pow(point.x - prevPoint.x, 2) + Math.pow(point.y - prevPoint.y, 2)
      );
      const angle = Math.atan2(point.y - prevPoint.y, point.x - prevPoint.x);
      
      return (
        <Animated.View
          key={`line-${index}`}
          style={[
            styles.lineSegment,
            {
              position: 'absolute',
              left: prevPoint.x,
              top: prevPoint.y,
              width: distance,
              height: 1, // 细线，从2像素改为1像素
              backgroundColor: '#e11d48',
              opacity: lineAnimations[index],
              transform: [
                {
                  rotate: `${angle}rad`,
                },
              ],
              transformOrigin: '0 50%',
            },
          ]}
        />
      );
    });
  };
  
  const renderPoints = () => {
    return data.map((item, index) => {
      const position = getPointPosition(item.rate, index);
      
      return (
        <Animated.View
          key={`point-${index}`}
          style={[
            styles.point,
            {
              left: position.x - pointRadius,
              top: position.y - pointRadius,
              opacity: lineAnimations[index],
              transform: [
                {
                  scale: lineAnimations[index].interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <LinearGradient
            colors={['#f43f5e', '#e11d48']}
            style={styles.pointGradient}
          />
        </Animated.View>
      );
    });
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
              colors={['#e11d48', '#be185d']}
              style={styles.iconBackground}
            >
              <Ionicons name="heart" size={20} color="white" />
            </LinearGradient>
            <ThemedText style={[styles.title, { color: isDark ? '#fff' : '#333' }]}>
              心率
            </ThemedText>
          </View>
        </View>
        
        {/* 心率显示 - 独立行居中 */}
        <View style={styles.currentHeartRateContainer}>
          <Animated.View style={[{ transform: [{ scale: heartRateScale }] }]}>
            <ThemedText style={[styles.currentHeartRateValue, { color: isDark ? '#fff' : '#333' }]}>
              {currentHeartRate} bpm
            </ThemedText>
          </Animated.View>
        </View>
        
        {/* 图表区域 - 可滑动 */}
        <View style={styles.chartContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[
              styles.scrollContent,
              { width: Math.max(screenWidth - 80, data.length * pointSpacing + 100) }
            ]}
            decelerationRate="fast"
          >
            {/* Y轴标签 */}
            <View style={styles.yAxisContainer}>
              <ThemedText style={[styles.yAxisLabel, { color: isDark ? '#A0AEC0' : '#718096' }]}>
                {maxRate}
              </ThemedText>
              <ThemedText style={[styles.yAxisLabel, { color: isDark ? '#A0AEC0' : '#718096' }]}>
                {Math.round((maxRate + minRate) / 2)}
              </ThemedText>
              <ThemedText style={[styles.yAxisLabel, { color: isDark ? '#A0AEC0' : '#718096' }]}>
                {minRate}
              </ThemedText>
            </View>
            
            {/* 图表主体 */}
            <View style={styles.chartContent}>
              {/* 网格线 */}
              <View style={styles.gridContainer}>
                {[0, 1, 2, 3].map(i => (
                  <View
                    key={`grid-${i}`}
                    style={[
                      styles.gridLine,
                      {
                        top: (i / 3) * chartHeight,
                        backgroundColor: isDark ? '#4A5568' : '#E2E8F0',
                      }
                    ]}
                  />
                ))}
              </View>
              
              {/* 折线和点 */}
              <View style={styles.lineContainer}>
                {renderLine()}
                {renderPoints()}
              </View>
              
              {/* X轴标签 */}
              <View style={styles.xAxisContainer}>
                {data.map((item, index) => (
                  <ThemedText
                    key={`x-label-${index}`}
                    style={[
                      styles.xAxisLabel,
                      {
                        left: index * pointSpacing - 15,
                        color: isDark ? '#A0AEC0' : '#718096',
                      }
                    ]}
                  >
                    {item.date}
                  </ThemedText>
                ))}
              </View>
            </View>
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
    marginBottom: 20, // 减少底部距离
    paddingVertical: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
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
  currentHeartRateContainer: {
    alignItems: 'center',
    marginBottom: 20,
    minHeight: 50,
    justifyContent: 'center',
    paddingVertical: 10,
  },
  currentHeartRateValue: {
    fontSize: 32,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    letterSpacing: -1,
    lineHeight: 40,
  },
  chartContainer: {
    marginVertical: 10,
  },
  scrollContent: {
    flexDirection: 'row',
    minWidth: '100%',
  },
  yAxisContainer: {
    width: 40,
    height: chartHeight,
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingRight: 8,
  },
  yAxisLabel: {
    fontSize: 10,
    fontFamily: 'monospace',
  },
  chartContent: {
    flex: 1,
    position: 'relative',
  },
  gridContainer: {
    position: 'absolute',
    width: '100%',
    height: chartHeight,
  },
  gridLine: {
    position: 'absolute',
    width: '100%',
    height: 1,
    opacity: 0.3,
  },
  lineContainer: {
    height: chartHeight,
    position: 'relative',
    flex: 1,
    minWidth: screenWidth - 120,
  },
  lineSegment: {
    height: 1, // 更细的线
    borderRadius: 0.5,
  },
  point: {
    position: 'absolute',
    width: pointRadius * 2,
    height: pointRadius * 2,
    borderRadius: pointRadius,
    overflow: 'hidden',
    shadowColor: '#e11d48',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 2,
  },
  pointGradient: {
    flex: 1,
    borderRadius: pointRadius,
  },
  xAxisContainer: {
    position: 'relative',
    height: 20,
    marginTop: 16,
  },
  xAxisLabel: {
    position: 'absolute',
    fontSize: 10,
    fontWeight: '500',
    width: 30,
    textAlign: 'center',
  },
});