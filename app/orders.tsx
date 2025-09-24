import React from 'react';
import { View, StyleSheet } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import BottomNavigation from '@/components/BottomNavigation';

export default function OrdersPage() {
    return (
        <ThemedView style={styles.container}>
            <View style={styles.content}>
                <ThemedText style={styles.title}>订单页面</ThemedText>
                <ThemedText style={styles.subtitle}>这里将显示订单相关内容</ThemedText>
            </View>
            <BottomNavigation activeTab="orders" />
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 16,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 16,
        color: '#666',
        textAlign: 'center',
    },
});
