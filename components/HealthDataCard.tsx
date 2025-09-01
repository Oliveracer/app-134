import React, { useRef, useEffect } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import { Card } from 'react-native-elements';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedText } from './ThemedText';
import { useColorScheme } from '@/hooks/useColorScheme';

interface HealthDataCardProps {
  title: string;
  value: string | number;
  unit?: string;
  icon: string;
  iconColor?: string;
  gradientColors?: string[];
  animationDelay?: number;
}

export default function HealthDataCard({
  title,
  value,
  unit,
  icon,
  iconColor = '#8b5cf6',
  gradientColors = ['#8b5cf6', '#a855f7'],
  animationDelay = 0
}: HealthDataCardProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  
  // 动画值
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  
  useEffect(() => {
    // 入场动画
    setTimeout(() => {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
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
    }, animationDelay);
    
    // 脉冲动画
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ]),
      { iterations: -1 }
    );
    
    // 延迟启动脉冲动画
    setTimeout(() => {
      pulseAnimation.start();
    }, animationDelay + 800);
    
    return () => {
      pulseAnimation.stop();
    };
  }, [animationDelay]);
  
  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: opacityAnim,
          transform: [
            { scale: scaleAnim },
            { translateY: slideAnim },
          ],
        },
      ]}
    >
      <Card containerStyle={[
        styles.card, 
        { 
          backgroundColor: isDark ? '#2D3748' : '#fff',
          borderColor: isDark ? '#4A5568' : '#E2E8F0',
        }
      ]}>
        {/* 背景渐变 */}
        <LinearGradient
          colors={[
            `${gradientColors[0]}15`,
            `${gradientColors[1]}15`,
          ]}
          style={styles.backgroundGradient}
        />
        
        {/* 内容区域 */}
        <Animated.View
          style={[
            styles.content,
            {
              transform: [{ scale: pulseAnim }],
            },
          ]}
        >
          {/* 图标区域 */}
          <View style={styles.iconContainer}>
            <LinearGradient
              colors={gradientColors}
              style={styles.iconBackground}
            >
              <Ionicons 
                name={icon as any} 
                size={24} 
                color="white" 
              />
            </LinearGradient>
          </View>
          
          {/* 数据区域 */}
          <View style={styles.dataContainer}>
            <ThemedText style={[styles.title, { color: isDark ? '#CBD5E0' : '#718096' }]}>
              {title}
            </ThemedText>
            <View style={styles.valueContainer}>
              <ThemedText style={[styles.value, { color: isDark ? '#fff' : '#333' }]}>
                {value}
              </ThemedText>
              {unit && (
                <ThemedText style={[styles.unit, { color: isDark ? '#A0AEC0' : '#8799A5' }]}>
                  {unit}
                </ThemedText>
              )}
            </View>
          </View>
          
          {/* 装饰线条 */}
          <LinearGradient
            colors={[gradientColors[0], 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.decorLine}
          />
        </Animated.View>
      </Card>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    margin: 8,
  },
  card: {
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    paddingVertical: 20,
    paddingHorizontal: 16,
    minHeight: 120,
    position: 'relative',
    overflow: 'hidden',
  },
  backgroundGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    position: 'relative',
  },
  iconContainer: {
    marginBottom: 12,
  },
  iconBackground: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#8b5cf6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  dataContainer: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  valueContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
  },
  value: {
    fontSize: 24,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  unit: {
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 4,
  },
  decorLine: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
    borderRadius: 1,
  },
});