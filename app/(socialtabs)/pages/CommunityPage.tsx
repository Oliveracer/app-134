/**
 * 社区页面 - 基于新设计的社交信息流
 * 替换原有的社区前端代码
 */
import React from 'react';
import { View, StyleSheet } from 'react-native';
import CommunityContainer from '../community/CommunityContainer';

export default function CommunityPage() {
  return (
    <View style={styles.container}>
      <CommunityContainer />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
});
