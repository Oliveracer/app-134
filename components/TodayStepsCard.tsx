import React, { useRef, useEffect, useState } from 'react';
import { 
  View, 
  Animated, 
  StyleSheet, 
} from 'react-native';
import { Card } from 'react-native-elements';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedText } from './ThemedText';
import { useColorScheme } from '@/hooks/useColorScheme';

interface TodayStepsCardProps {
  steps: number;
}

export default function TodayStepsCard({ steps }: TodayStepsCardProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  
  const [displaySteps, setDisplaySteps] = useState(0);
  
  useEffect(() => {
    // 重置显示步数
    setDisplaySteps(0);
    
    // 数字增长动画
    const timer = setTimeout(() => {
      const startTime = Date.now();
      const duration = 2000;
      
      const animate = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // 使用缓动函数
        const easeOutQuart = 1 - Math.pow(1 - progress, 4);
        const currentSteps = Math.floor(steps * easeOutQuart);
        
        setDisplaySteps(currentSteps);
        
        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          setDisplaySteps(steps); // 确保最终值准确
        }
      };
      
      animate();
      
    }, 800);
    
    return () => {
      clearTimeout(timer);
    };
    
  }, [steps]);
  
  return (
    <Card containerStyle={[
      styles.card, 
      { backgroundColor: isDark ? '#2D3748' : '#fff' }
    ]}>
      {/* 标题区域 */}
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <LinearGradient
            colors={['#8b5cf6', '#7c3aed']}
            style={styles.iconBackground}
          >
            <Ionicons name="footsteps" size={20} color="white" />
          </LinearGradient>
          <ThemedText style={[styles.title, { color: isDark ? '#fff' : '#333' }]}>
            今日步数
          </ThemedText>
        </View>
      </View>
      
      {/* 步数显示区域 */}
      <View style={styles.stepsContainer}>
        <ThemedText style={[styles.stepsNumber, { color: isDark ? '#fff' : '#333' }]}>
          {displaySteps.toLocaleString()}
        </ThemedText>

      </View>
    </Card>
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
  stepsContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  stepsNumber: {
    fontSize: 48,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    letterSpacing: -2,
    lineHeight: 56,
  },
  stepsUnit: {
    fontSize: 16,
    marginTop: 8,
    fontWeight: '600',
  },
});