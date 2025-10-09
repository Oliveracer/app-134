import React from 'react';
import {
    StyleSheet,
    SafeAreaView,
    StatusBar,
    View,
    Platform,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useColorScheme } from '@/hooks/useColorScheme';

export default function EcoTourismPage() {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    return (
        <View style={[styles.container, { backgroundColor: isDark ? '#1A202C' : '#FFFFFF' }]}>
            <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

            {/* 为刘海屏和状态栏留出更多空间 */}
            <View style={styles.topSpacer} />

            <SafeAreaView style={styles.safeArea}>
                {/* WebView - 调整高度避免被遮挡 */}
                <WebView
                    source={{ uri: 'http://kjias.shop/' }}
                    style={styles.webView}
                    javaScriptEnabled={true}
                    domStorageEnabled={true}
                    startInLoadingState={false}
                    scalesPageToFit={true}
                    mixedContentMode="compatibility"
                    allowsInlineMediaPlayback={true}
                    mediaPlaybackRequiresUserAction={false}
                    allowsFullscreenVideo={true}
                    userAgent="Mozilla/5.0 (Linux; Android 10; SM-G973F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.120 Mobile Safari/537.36"
                />
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    topSpacer: {
        height: Platform.OS === 'ios' ? 44 : 24, // iOS状态栏高度44px，Android 24px
    },
    safeArea: {
        flex: 1,
    },
    webView: {
        flex: 1,
    },
});
