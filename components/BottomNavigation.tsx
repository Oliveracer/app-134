import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { useRouter } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';

// SVG图标组件
const C2CIcon = ({ selected }: { selected: boolean }) => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        {!selected ? (
            <>
                <Circle cx="3.82994" cy="3.82994" r="2.92994" transform="matrix(-1 0 0 1 11.8911 4)" stroke="#7A8080" strokeWidth="1.8" />
                <Path d="M2.99961 20.0001V16.6001C2.99961 14.9432 4.34275 13.6001 5.99961 13.6001H9.59961C11.2565 13.6001 12.5996 14.9432 12.5996 16.6001V20.0001" stroke="#7A8080" strokeWidth="1.8" />
                <Circle cx="3.82994" cy="3.82994" r="2.92994" transform="matrix(-1 0 0 1 20.9685 4)" stroke="#7A8080" strokeWidth="1.8" />
                <Path d="M13.6664 13.6001H18.1331C19.7899 13.6001 21.1331 14.9432 21.1331 16.6001V20.0001" stroke="#7A8080" strokeWidth="1.8" />
            </>
        ) : (
            <>
                <Circle cx="3.82994" cy="3.82994" r="3.82994" transform="matrix(-1 0 0 1 11.8916 4)" fill="#0A130F" />
                <Circle cx="3.82994" cy="3.82994" r="2.92994" transform="matrix(-1 0 0 1 20.9688 4)" stroke="#0A130F" strokeWidth="1.8" />
                <Path d="M13.6666 13.6001H18.1333C19.7902 13.6001 21.1333 14.9432 21.1333 16.6001V20.0001" stroke="#0A130F" strokeWidth="1.8" />
                <Path d="M3 15.752C3 14.0951 4.34315 12.752 6 12.752H10C11.6569 12.752 13 14.0951 13 15.752V20H3L3 15.752Z" fill="#0A130F" />
            </>
        )}
    </Svg>
);

const OrdersIcon = ({ selected }: { selected: boolean }) => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        {!selected ? (
            <>
                <Path d="M6 5V20H19V5H6Z" stroke="#7A8080" strokeWidth="1.8" strokeLinecap="round" />
                <Path d="M8.75 10H15.25M8.75 13.5H11.25" stroke="#7A8080" strokeWidth="1.8" />
            </>
        ) : (
            <Path d="M19.8008 20.8008H5V4H19.8008V20.8008ZM8.65039 12.5V14.3008H11.1504V12.5H8.65039ZM8.65039 9V10.8008H15.1504V9H8.65039Z" fill="#0A130F" />
        )}
    </Svg>
);

const AdsIcon = ({ selected }: { selected: boolean }) => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        {!selected ? (
            <>
                <Path d="M5 9V15.5H9.5L16.5 19H19.5V5H16.5L9 9H5Z" stroke="#7A8080" strokeWidth="1.8" />
                <Path d="M8.5 19.5V8" stroke="#7A8080" strokeWidth="1.8" />
            </>
        ) : (
            <>
                <Path d="M16.5 3.99976L9.5 7.71845V16.4998L16.5 19.9998H20.5V3.99976H16.5Z" fill="#0A130F" />
                <Path d="M4 8V16H8V8H4Z" fill="#0A130F" />
                <Path d="M8.5 15V18" stroke="#0A130F" strokeWidth="1.8" />
            </>
        )}
    </Svg>
);

const ChatIcon = ({ selected }: { selected: boolean }) => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        {selected ? (
            <Path d="M20.8008 20.4902L19.4375 19.6719L17.1523 18.3008H4V4H20.8008V20.4902ZM8.90039 11.5V13.3008H11.9004V11.5H8.90039ZM8.90039 8.5V10.3008H14.9004V8.5H8.90039Z" fill="#0A130F" />
        ) : (
            <Path d="M9 9.5H15M9 12.5H12M5 17.5V5H20V19L17.5 17.5H5Z" stroke="#919191" strokeWidth="1.8" />
        )}
    </Svg>
);

const ProfileIcon = ({ selected }: { selected: boolean }) => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        {selected ? (
            <>
                <Circle cx="11.75" cy="8.25" r="3.35" fill="#0A130F" stroke="#0A130F" strokeWidth="1.8" />
                <Path d="M9 13.9004H14C16.8167 13.9004 19.0996 16.1833 19.0996 19V19.0996H3.90039V19C3.90039 16.1833 6.18335 13.9004 9 13.9004Z" fill="#0A130F" stroke="#0A130F" strokeWidth="1.8" />
            </>
        ) : (
            <>
                <Circle cx="11.75" cy="8.25" r="3.35" stroke="#7A8080" strokeWidth="1.8" />
                <Path d="M9 13.9004H14C16.8167 13.9004 19.0996 16.1833 19.0996 19V19.0996H3.90039V19C3.90039 16.1833 6.18335 13.9004 9 13.9004Z" stroke="#7A8080" strokeWidth="1.8" />
            </>
        )}
    </Svg>
);

interface BottomNavigationProps {
    activeTab: 'c2c' | 'orders' | 'ads' | 'chat' | 'profile';
}

export default function BottomNavigation({ activeTab }: BottomNavigationProps) {
    const router = useRouter();

    const handleTabPress = (tab: 'c2c' | 'orders' | 'ads' | 'chat' | 'profile') => {
        switch (tab) {
            case 'c2c':
                router.push('/new-page');
                break;
            case 'orders':
                router.push('/orders');
                break;
            case 'ads':
                router.push('/ads');
                break;
            case 'chat':
                router.push('/chat');
                break;
            case 'profile':
                router.push('/profile');
                break;
        }
    };

    return (
        <View style={styles.bottomNav}>
            <TouchableOpacity
                style={styles.navItem}
                onPress={() => handleTabPress('c2c')}
            >
                <C2CIcon selected={activeTab === 'c2c'} />
                <ThemedText style={[styles.navLabel, activeTab === 'c2c' && styles.navLabelActive]}>
                    C2C
                </ThemedText>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.navItem}
                onPress={() => handleTabPress('orders')}
            >
                <OrdersIcon selected={activeTab === 'orders'} />
                <ThemedText style={[styles.navLabel, activeTab === 'orders' && styles.navLabelActive]}>
                    订单
                </ThemedText>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.navItem}
                onPress={() => handleTabPress('ads')}
            >
                <AdsIcon selected={activeTab === 'ads'} />
                <ThemedText style={[styles.navLabel, activeTab === 'ads' && styles.navLabelActive]}>
                    广告
                </ThemedText>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.navItem}
                onPress={() => handleTabPress('chat')}
            >
                <ChatIcon selected={activeTab === 'chat'} />
                <ThemedText style={[styles.navLabel, activeTab === 'chat' && styles.navLabelActive]}>
                    聊天
                </ThemedText>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.navItem}
                onPress={() => handleTabPress('profile')}
            >
                <ProfileIcon selected={activeTab === 'profile'} />
                <ThemedText style={[styles.navLabel, activeTab === 'profile' && styles.navLabelActive]}>
                    我的
                </ThemedText>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    bottomNav: {
        flexDirection: 'row',
        backgroundColor: '#FFFFFF',
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderTopWidth: 1,
        borderTopColor: '#E0E0E0',
        justifyContent: 'space-around',
        alignItems: 'center',
    },
    navItem: {
        alignItems: 'center',
        justifyContent: 'center',
        flex: 1,
    },
    navLabel: {
        fontSize: 12,
        fontWeight: '400',
        color: '#7A8080',
        marginTop: 4,
    },
    navLabelActive: {
        color: '#0A130F',
        fontWeight: '500',
    },
});
