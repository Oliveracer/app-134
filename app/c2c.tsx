import React, { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  AppState,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Path, Rect, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColorScheme } from '@/hooks/useColorScheme';
import { ChatTab } from './C2C/Chat';
import {
  fetchPublicBuyOrders,
  fetchPublicSellOrders,
  fetchUserOrders,
  type FetchPublicBuyOrdersParams,
  type FetchPublicSellOrdersParams,
  type FetchUserOrdersParams,
  type Pagination,
  type PublicBuyOrder,
  type PublicSellOrder,
  type UserOrder,
  ApiError,
  fetchVerificationStatus,
  type VerificationStatus,
  fetchUserProfile,
  type UserProfile,
  extractNickname,
  extractAvatarUrl,
} from '@/utils/ctoc';
import {
  getMyAds,
  updateAdStatus,
  deleteAd,
  editSellOrder,
  editBuyOrder,
  type TeamLeaderAd,
  type OrderStatus as AdOrderStatus,
  type TeamLeaderAdType,
  type SellOrder,
  type BuyOrder,
  type EditSellOrderParams,
  type EditBuyOrderParams,
} from '@/utils/teamLeaderAds';
import { useWallet } from '@/contexts/WalletContext';
import EditAdModal from '@/components/EditAdModal';

const CURRENCY_SYMBOL = '\u00A5';
const DEFAULT_LIMIT = 20;

type TabKey = 'buy' | 'sell';
type NavKey = 'c2c' | 'orders' | 'ads' | 'chat' | 'profile';

type PublishModalMode = 'prompt' | 'loading';

type CurrencyType = 'USDT' | 'LIF';
type PaymentMethod = 'wechat' | 'alipay' | 'bank';

type FilterState = {
  currency: CurrencyType | null;
  minAmount: string;
  maxAmount: string;
  paymentMethods: PaymentMethod[];
};

type OrderListState<T> = {
  data: T[];
  pagination: Pagination | null;
  isLoading: boolean;
  error: string | null;
};

const C2CIcon = ({ active }: { active: boolean }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    {active ? (
      <>
        <Circle cx="3.82994" cy="3.82994" r="3.82994" transform="matrix(-1 0 0 1 11.8916 4)" fill="#0A130F" />
        <Circle cx="3.82994" cy="3.82994" r="2.92994" transform="matrix(-1 0 0 1 20.9688 4)" stroke="#0A130F" strokeWidth={1.8} />
        <Path d="M13.6666 13.6001H18.1333C19.7902 13.6001 21.1333 14.9432 21.1333 16.6001V20.0001" stroke="#0A130F" strokeWidth={1.8} />
        <Path d="M3 15.752C3 14.0951 4.34315 12.752 6 12.752H10C11.6569 12.752 13 14.0951 13 15.752V20H3L3 15.752Z" fill="#0A130F" />
      </>
    ) : (
      <>
        <Circle cx="3.82994" cy="3.82994" r="2.92994" transform="matrix(-1 0 0 1 11.8911 4)" stroke="#7A8080" strokeWidth={1.8} />
        <Path d="M2.99961 20.0001V16.6001C2.99961 14.9432 4.34275 13.6001 5.99961 13.6001H9.59961C11.2565 13.6001 12.5996 14.9432 12.5996 16.6001V20.0001" stroke="#7A8080" strokeWidth={1.8} />
        <Circle cx="3.82994" cy="3.82994" r="2.92994" transform="matrix(-1 0 0 1 20.9685 4)" stroke="#7A8080" strokeWidth={1.8} />
        <Path d="M13.6664 13.6001H18.1331C19.7899 13.6001 21.1331 14.9432 21.1331 16.6001V20.0001" stroke="#7A8080" strokeWidth={1.8} />
      </>
    )}
  </Svg>
);

const OrderIcon = ({ active }: { active: boolean }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    {active ? (
      <Path d="M19.8008 20.8008H5V4H19.8008V20.8008ZM8.65039 12.5V14.3008H11.1504V12.5H8.65039ZM8.65039 9V10.8008H15.1504V9H8.65039Z" fill="#0A130F" />
    ) : (
      <>
        <Path d="M6 5V20H19V5H6Z" stroke="#7A8080" strokeWidth={1.8} strokeLinecap="round" />
        <Path d="M8.75 10H15.25M8.75 13.5H11.25" stroke="#7A8080" strokeWidth={1.8} />
      </>
    )}
  </Svg>
);

const AdIcon = ({ active }: { active: boolean }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    {active ? (
      <>
        <Path d="M16.5 3.99976L9.5 7.71845V16.4998L16.5 19.9998H20.5V3.99976H16.5Z" fill="#0A130F" />
        <Path d="M4 8V16H8V8H4Z" fill="#0A130F" />
        <Path d="M8.5 15V18" stroke="#0A130F" strokeWidth={1.8} />
      </>
    ) : (
      <>
        <Path d="M5 9V15.5H9.5L16.5 19H19.5V5H16.5L9 9H5Z" stroke="#7A8080" strokeWidth={1.8} />
        <Path d="M8.5 19.5V8" stroke="#7A8080" strokeWidth={1.8} />
      </>
    )}
  </Svg>
);

const ChatIcon = ({ active }: { active: boolean }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    {active ? (
      <Path d="M20.8008 20.4902L19.4375 19.6719L17.1523 18.3008H4V4H20.8008V20.4902ZM8.90039 11.5V13.3008H11.9004V11.5H8.90039ZM8.90039 8.5V10.3008H14.9004V8.5H8.90039Z" fill="#0A130F" />
    ) : (
      <Path d="M9 9.5H15M9 12.5H12M5 17.5V5H20V19L17.5 17.5H5Z" stroke="#919191" strokeWidth={1.8} />
    )}
  </Svg>
);

const ProfileIcon = ({ active }: { active: boolean }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    {active ? (
      <>
        <Circle cx="11.75" cy="8.25" r="3.35" fill="#0A130F" stroke="#0A130F" strokeWidth={1.8} />
        <Path d="M9 13.9004H14C16.8167 13.9004 19.0996 16.1833 19.0996 19V19.0996H3.90039V19C3.90039 16.1833 6.18335 13.9004 9 13.9004Z" fill="#0A130F" stroke="#0A130F" strokeWidth={1.8} />
      </>
    ) : (
      <>
        <Circle cx="11.75" cy="8.25" r="3.35" stroke="#7A8080" strokeWidth={1.8} />
        <Path d="M9 13.9004H14C16.8167 13.9004 19.0996 16.1833 19.0996 19V19.0996H3.90039V19C3.90039 16.1833 6.18335 13.9004 9 13.9004Z" stroke="#7A8080" strokeWidth={1.8} />
      </>
    )}
  </Svg>
);

const FilterIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 13 13" fill="none">
    <Path d="M5.5 7V12.5L8 10V7L12 3V1H1V3L5.5 7Z" stroke="#0A130F" strokeLinejoin="round" />
  </Svg>
);

const NAV_ICON_MAP: Record<NavKey, React.FC<{ active: boolean }>> = {
  c2c: C2CIcon,
  orders: OrderIcon,
  ads: AdIcon,
  chat: ChatIcon,
  profile: ProfileIcon,
};

const NAV_ITEMS: { key: NavKey; label: string }[] = [
  { key: 'c2c', label: 'C2C' },
  { key: 'orders', label: '订单' },
  { key: 'ads', label: '广告' },
  { key: 'chat', label: '聊天' },
  { key: 'profile', label: '我的' },
];

const createInitialState = <T,>(): OrderListState<T> => ({
  data: [],
  pagination: null,
  isLoading: false,
  error: null,
});

const trimDecimal = (value?: string | null): string => {
  if (!value) {
    return '--';
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return '--';
  }

  const normalized = trimmed.replace(/(\.\d*?[1-9])0+$|\.0+$/, '$1');
  return normalized.length > 0 ? normalized : trimmed;
};

const formatCurrency = (value?: string | null): string => {
  const decimal = trimDecimal(value);
  return decimal === '--' ? decimal : `${CURRENCY_SYMBOL}${decimal}`;
};

const formatLimitRange = (min?: string | null, max?: string | null): string => {
  const hasMin = typeof min === 'string' && min.length > 0;
  const hasMax = typeof max === 'string' && max.length > 0;
  const minText = hasMin ? trimDecimal(min) : null;
  const maxText = hasMax ? trimDecimal(max) : null;

  if (!hasMin && !hasMax) {
    return '--';
  }

  if (!hasMin && hasMax) {
    return `0-${maxText} Lif`;
  }

  if (hasMin && !hasMax) {
    return `${minText}+ Lif`;
  }

  return `${minText}-${maxText} Lif`;
};

const formatPercentage = (value?: number | null): string => {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return '--';
  }

  const normalized = value <= 1 ? value * 100 : value;
  return `${normalized.toFixed(2)}%`;
};

const formatMinutes = (value?: number | null, fallback = 15): string => {
  if (typeof value === 'number' && value >= 0) {
    return `${value} 分钟`;
  }

  return `${fallback} 分钟`;
};

const formatPaymentMethods = (methods?: { name?: string | null }[]): string => {
  if (!methods || methods.length === 0) {
    return '--';
  }

  const paymentMethodMap: Record<string, string> = {
    wechat: '微信',
    alipay: '支付宝',
  };

  const names = methods
    .map(item => item?.name?.trim())
    .filter((name): name is string => Boolean(name))
    .map(name => paymentMethodMap[name] || name);

  return names.length > 0 ? names.join(' / ') : '--';
};
// ProfileContent 组件 - “我的”页面
const ProfileContent = ({ onPaymentMethodsPress }: { onPaymentMethodsPress: () => void }) => {
  const { currentAddress } = useWallet();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // 获取用户资料
  const loadUserProfile = useCallback(async () => {
    if (!currentAddress) {
      setProfileError('请先连接钱包');
      return;
    }

    setIsLoadingProfile(true);
    setProfileError(null);

    try {
      const profile = await fetchUserProfile(currentAddress);
      setUserProfile(profile);
    } catch (error) {
      console.error('Failed to load user profile:', error);
      if (error instanceof ApiError) {
        setProfileError(error.message);
      } else {
        setProfileError('获取用户资料失败,请稍后重试');
      }
    } finally {
      setIsLoadingProfile(false);
    }
  }, [currentAddress]);

  // 处理我的信息按钮点击
  // 处理发布广告按钮点击
  useEffect(() => {
    loadUserProfile();
  }, [loadUserProfile]);

  // 获取用户头像显示内容
  const getAvatarContent = () => {
    if (isLoadingProfile) {
      return <ActivityIndicator color="#0A130F" size="small" />;
    }

    const avatarUrl = extractAvatarUrl(userProfile);

    if (avatarUrl) {
      return (
        <Image
          source={{ uri: avatarUrl }}
          style={styles.profileAvatarImage}
          onError={() => {
            // 头像加载失败时回退到昵称首字母显示
            setUserProfile(prev => {
              if (prev) {
                return { ...prev, avatar_url: '', avatar: '', profile_image: '' };
              }
              return null;
            });
          }}
        />
      );
    }

    // 显示昵称首字母作为头像
    const nickname = extractNickname(userProfile);
    const initial = nickname.slice(0, 1).toUpperCase();
    return <Text style={styles.profileAvatarText}>{initial || '?'}</Text>;
  };

  // 获取显示的用户名
  const getDisplayName = () => {
    if (isLoadingProfile) return '--';
    if (profileError) return '--';

    return extractNickname(userProfile);
  };

  return (
      <View style={styles.profileContainer}>
        {/* 顶部返回按钮 */}
        <View style={styles.profileTopBar}>
          <TouchableOpacity style={styles.profileBackButton}>
            <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <Path d="M15 18L9 12L15 6" stroke="#0A130F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </Svg>
          </TouchableOpacity>
        </View>

        {/* 顶部用户信息区域 */}
        <View style={styles.profileHeader}>
          <View style={styles.profileUserInfo}>
            <View style={styles.profileAvatar}>
              {getAvatarContent()}
            </View>
            <View style={styles.profileNameContainer}>
              <View style={styles.profileNameRow}>
                <Text style={styles.profileUserName}>{getDisplayName()}</Text>
                <TouchableOpacity style={styles.profileEditButton} onPress={loadUserProfile}>
                  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <Path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke="#666666" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <Path d="m18.5 2.5 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="#666666" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </Svg>
                </TouchableOpacity>
              </View>
              <TouchableOpacity 
                style={styles.profileUserIdContainer}
                onPress={async () => {
                  if (userProfile?.chat_id) {
                    await Clipboard.setStringAsync(userProfile.chat_id);
                    Alert.alert('已复制', `聊天ID已复制到剪贴板: ${userProfile.chat_id}`);
                  }
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.profileUserId}>聊天 ID: {userProfile?.chat_id || '--'}</Text>
                {userProfile?.chat_id && (
                  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none" style={styles.copyIcon}>
                    <Rect x="9" y="9" width="13" height="13" rx="2" ry="2" stroke="#666666" strokeWidth="2"/>
                    <Path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" stroke="#666666" strokeWidth="2"/>
                  </Svg>
                )}
              </TouchableOpacity>
            </View>
          </View>
          {/* 加载失败提示 */}
          {profileError && (
            <View style={styles.profileErrorContainer}>
              <Text style={styles.profileErrorText}>{profileError}</Text>
              <TouchableOpacity onPress={loadUserProfile} style={styles.profileRetryButton}>
                <Text style={styles.profileRetryText}>重试</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* 用户统计卡片 */}
        <View style={styles.profileStatsCard}>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>1</Text>
              <Text style={styles.statLabel}>30日成单数</Text>
              <Text style={styles.statSubValue}>0.00 分钟</Text>
              <Text style={styles.statSubLabel}>30日平均放款时长</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>100.00%</Text>
              <Text style={styles.statLabel}>30日成单率</Text>
              <Text style={styles.statSubValue}>2.18 分钟</Text>
              <Text style={styles.statSubLabel}>30日平均付款时长</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.moreDataButton}>
            <Text style={styles.moreDataText}>更多数据</Text>
          </TouchableOpacity>
        </View>

        {/* 收款方式菜单 */}
        <View style={styles.profileMenuContainer}>
          <TouchableOpacity style={styles.profileMenuItem} onPress={() => {
            console.log('点击收款方式按钮');
            onPaymentMethodsPress();
          }}>
            <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <Rect x="2" y="4" width="20" height="16" rx="2" stroke="#0A130F" strokeWidth="2"/>
              <Path d="M2 10h20" stroke="#0A130F" strokeWidth="2"/>
            </Svg>
            <Text style={styles.profileMenuText}>收款方式</Text>
            <Svg width="20" height="20" viewBox="0 0 24 24" fill="none" style={styles.profileMenuArrow}>
              <Path d="M9 18L15 12L9 6" stroke="#999999" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </Svg>
          </TouchableOpacity>

          <TouchableOpacity style={styles.profileMenuItem}>
            <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <Circle cx="12" cy="12" r="3" stroke="#0A130F" strokeWidth="2"/>
              <Path d="M12 1v6m0 6v6M3.93 3.93l4.24 4.24m8.48 8.48l4.24 4.24M1 12h6m6 0h6M3.93 20.07l4.24-4.24m8.48-8.48l4.24-4.24" stroke="#0A130F" strokeWidth="2" strokeLinecap="round"/>
            </Svg>
            <Text style={styles.profileMenuText}>设置</Text>
            <Svg width="20" height="20" viewBox="0 0 24 24" fill="none" style={styles.profileMenuArrow}>
              <Path d="M9 18L15 12L9 6" stroke="#999999" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </Svg>
          </TouchableOpacity>

          <TouchableOpacity style={styles.profileMenuItem}>
            <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <Path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" stroke="#0A130F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </Svg>
            <Text style={styles.profileMenuText}>联系客服</Text>
            <Svg width="20" height="20" viewBox="0 0 24 24" fill="none" style={styles.profileMenuArrow}>
              <Path d="M9 18L15 12L9 6" stroke="#999999" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </Svg>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.profileMenuItem, styles.profileMenuItemLast]}>
            <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <Path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="#0A130F" strokeWidth="2"/>
              <Circle cx="12" cy="12" r="3" stroke="#0A130F" strokeWidth="2"/>
            </Svg>
            <Text style={styles.profileMenuText}>隐私政策</Text>
            <Svg width="20" height="20" viewBox="0 0 24 24" fill="none" style={styles.profileMenuArrow}>
              <Path d="M9 18L15 12L9 6" stroke="#999999" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </Svg>
          </TouchableOpacity>
        </View>
      </View>
    );
};

const buildCompletionText = (total?: number | null, rate?: number | null): string => {
  const totalText = typeof total === 'number' && Number.isFinite(total) ? total : '--';
  const rateText = formatPercentage(rate);
  return `已完成 ${totalText} (${rateText})`;
};

const resolveVerificationErrorMessage = (error: unknown): string => {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return '未授权';
    }
    if (error.status === 429) {
      return '请求过于频繁';
    }
    if (error.status && error.status >= 500) {
      return '服务器错误';
    }
    if (error.message) {
      return error.message;
    }
  } else if (error instanceof Error) {
    const message = error.message || '';
    const statusMatch = message.match(/(\d{3})(?!.*\d)/);
    const status = statusMatch ? parseInt(statusMatch[1], 10) : undefined;

    if (status === 401 || message.includes('未授权')) {
      return '未授权';
    }
    if (status === 429 || message.includes('请求过于频繁')) {
      return '请求过于频繁';
    }
    if (status && status >= 500) {
      return '服务器错误';
    }
    if (message && !message.startsWith('Verification status request failed')) {
      return message;
    }
  }
  return '未知错误';
};

const getLeaderInitial = (name?: string | null, wallet?: string | null): string => {
  const source = (name || wallet || '').trim().replace(/-(用户|用户昵称)/, '');
  if (!source) {
    return '未知';
  }

  return source.slice(0, 1).toUpperCase();
};

const C2CScreen = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { currentAddress } = useWallet();
  const [activeTab, setActiveTab] = useState<TabKey>('buy');
  const [activeNav, setActiveNav] = useState<NavKey>('c2c');
  const [sellState, setSellState] = useState<OrderListState<PublicSellOrder>>(() => createInitialState<PublicSellOrder>());
  const [buyState, setBuyState] = useState<OrderListState<PublicBuyOrder>>(() => createInitialState<PublicBuyOrder>());
  const [refreshing, setRefreshing] = useState(false);
  // 处理发布广告按钮点击
  const [showAdContent, setShowAdContent] = useState(false);
  // 处理订单列表按钮点击
  const [showOrderContent, setShowOrderContent] = useState(false);
  // 处理我的信息按钮点击
  const [showProfileContent, setShowProfileContent] = useState(false);
  const [showChatContent, setShowChatContent] = useState(false);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [publishModalMode, setPublishModalMode] = useState<PublishModalMode>('prompt');
  const [publishError, setPublishError] = useState<string | null>(null);
  const [showChatActionModal, setShowChatActionModal] = useState(false);
  const [showAddFriendModal, setShowAddFriendModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [showAmountModal, setShowAmountModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  
  // 筛选条件状态
  const [filters, setFilters] = useState<FilterState>({
    currency: null,
    minAmount: '',
    maxAmount: '',
    paymentMethods: [],
  });
  
  // 临时筛选状态（用于弹窗编辑）
  const [tempFilters, setTempFilters] = useState<FilterState>({
    currency: null,
    minAmount: '',
    maxAmount: '',
    paymentMethods: [],
  });
  const [searchChatId, setSearchChatId] = useState('');
  const [searchResult, setSearchResult] = useState<any>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [inviteMessage, setInviteMessage] = useState('');
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus | null>(null);
  const [isLoadingVerification, setIsLoadingVerification] = useState(false);

  // 广告列表状态
  const [myAds, setMyAds] = useState<TeamLeaderAd[]>([]);
  const [isLoadingAds, setIsLoadingAds] = useState(false);
  const [adsError, setAdsError] = useState<string | null>(null);

  // 更多操作弹窗状态
  const [showAdActionsModal, setShowAdActionsModal] = useState(false);
  const [selectedAd, setSelectedAd] = useState<TeamLeaderAd | null>(null);

  // 编辑广告模态框状态
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingOrder, setEditingOrder] = useState<SellOrder | BuyOrder | null>(null);
  const [editingType, setEditingType] = useState<'sell' | 'buy'>('sell');

  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';


  const loadSellOrders = useCallback(async (page = 1) => {
    setSellState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      // 构建筛选参数（仅支付方式由后端筛选）
      const params: FetchPublicSellOrdersParams = {
        status: 'listed',
        limit: DEFAULT_LIMIT,
        page,
      };

      // 添加支付方式筛选（后端支持）
      if (filters.paymentMethods.length > 0) {
        params.paymentMethods = filters.paymentMethods;
      }

      const response = await fetchPublicSellOrders(params);

      // 前端筛选：币种和金额
      let filteredData = response.data;

      // 币种筛选
      if (filters.currency) {
        filteredData = filteredData.filter((order) => {
          const assetSymbol = (order as any).asset_symbol || (order as any).asset?.symbol;
          return assetSymbol === filters.currency;
        });
      }

      // 金额筛选
      if (filters.minAmount || filters.maxAmount) {
        filteredData = filteredData.filter((order) => {
          const amount = parseFloat((order as any).total_cny_amount || order.available_cny_amount || '0');
          const min = filters.minAmount ? parseFloat(filters.minAmount) : 0;
          const max = filters.maxAmount ? parseFloat(filters.maxAmount) : Infinity;
          return amount >= min && amount <= max;
        });
      }

      setSellState({
        data: filteredData,
        pagination: response.pagination,
        isLoading: false,
        error: null,
      });

      console.log('卖单筛选结果:', {
        原始数据: response.data.length,
        筛选后: filteredData.length,
        筛选条件: filters,
      });
    } catch (error) {
      setSellState((prev) => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : '加载出售订单失败',
      }));
    }
  }, [filters]);

  const loadBuyOrders = useCallback(async (page = 1) => {
    setBuyState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      // 构建筛选参数（仅支付方式由后端筛选）
      const params: FetchPublicBuyOrdersParams = {
        limit: DEFAULT_LIMIT,
        page,
        sortBy: 'created_at',
        sortOrder: 'desc',
      };

      // 添加支付方式筛选（后端支持）
      if (filters.paymentMethods.length > 0) {
        params.paymentMethods = filters.paymentMethods;
      }

      const response = await fetchPublicBuyOrders(params);

      // 前端筛选：币种和金额
      let filteredData = response.data;

      // 币种筛选
      if (filters.currency) {
        filteredData = filteredData.filter((order) => {
          const assetSymbol = (order as any).asset_symbol || (order as any).asset?.symbol;
          return assetSymbol === filters.currency;
        });
      }

      // 金额筛选
      if (filters.minAmount || filters.maxAmount) {
        filteredData = filteredData.filter((order) => {
          const amount = parseFloat(order.total_cny_amount || order.available_cny_amount || '0');
          const min = filters.minAmount ? parseFloat(filters.minAmount) : 0;
          const max = filters.maxAmount ? parseFloat(filters.maxAmount) : Infinity;
          return amount >= min && amount <= max;
        });
      }

      setBuyState({
        data: filteredData,
        pagination: response.pagination,
        isLoading: false,
        error: null,
      });

      console.log('买单筛选结果:', {
        原始数据: response.data.length,
        筛选后: filteredData.length,
        筛选条件: filters,
      });
    } catch (error) {
      setBuyState((prev) => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : '加载购买订单失败',
      }));
    }
  }, [filters]);
  const refreshVerificationStatus = useCallback(async () => {
    if (!currentAddress) {
      setVerificationStatus(null);
      return null;
    }

    setIsLoadingVerification(true);
    setPublishError(null);

    try {
      const data = await fetchVerificationStatus(currentAddress);
      setVerificationStatus(data);
      setPublishError(null);
      return data;
    } catch (error) {
      console.warn('Failed to fetch verification status', error);
      setVerificationStatus(null);
      const errorMessage = resolveVerificationErrorMessage(error);
      setPublishError(errorMessage);
      return null;
    } finally {
      setIsLoadingVerification(false);
    }
  }, [currentAddress]);

  // 搜索好友
  const searchFriend = useCallback(async (chatId: string) => {
    if (!currentAddress || !chatId.trim()) return null;
    
    setIsSearching(true);
    try {
      const response = await fetch(`https://life-mainnet.com/ctoc/v1/chat/friends/search?chat_id=${encodeURIComponent(chatId.trim())}`, {
        method: 'GET',
        headers: {
          'X-Wallet-Address': currentAddress,
          'Content-Type': 'application/json',
        },
      });
      
      const data = await response.json();
      if (response.ok) {
        setSearchResult(data.data);
        return data.data;
      } else {
        setSearchResult(null);
        Alert.alert('搜索失败', data.message || '用户不存在');
        return null;
      }
    } catch (error) {
      console.error('搜索好友失败:', error);
      Alert.alert('搜索失败', '网络错误，请重试');
      setSearchResult(null);
      return null;
    } finally {
      setIsSearching(false);
    }
  }, [currentAddress]);

  // 发送好友邀请
  const sendFriendInvite = useCallback(async (chatId: string, message: string = '') => {
    if (!currentAddress || !chatId.trim()) return false;
    
    try {
      const response = await fetch('https://life-mainnet.com/ctoc/v1/chat/friends/invitations', {
        method: 'POST',
        headers: {
          'X-Wallet-Address': currentAddress,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: chatId.trim(),
          message: message.trim(),
        }),
      });
      
      const data = await response.json();
      if (response.ok) {
        Alert.alert('成功', '好友申请已发送');
        return true;
      } else {
        Alert.alert('发送失败', data.message || '发送好友申请失败');
        return false;
      }
    } catch (error) {
      console.error('发送好友邀请失败:', error);
      Alert.alert('发送失败', '网络错误，请重试');
      return false;
    }
  }, [currentAddress]);

  // 处理添加好友
  const handleAddFriend = useCallback(async () => {
    if (!searchChatId.trim()) {
      Alert.alert('提示', '请输入Chat ID');
      return;
    }
    
    const result = await searchFriend(searchChatId);
    if (result) {
      if (result.relationship.is_self) {
        Alert.alert('提示', '不能添加自己为好友');
        return;
      }
      
      if (result.relationship.is_friend) {
        Alert.alert('提示', '该用户已经是您的好友');
        return;
      }
      
      if (result.relationship.outgoing_invite_id) {
        Alert.alert('提示', '您已经向该用户发送过好友申请');
        return;
      }
    }
  }, [searchChatId, searchFriend]);

  // 处理发送邀请
  const handleSendInvite = useCallback(async () => {
    if (!searchResult) return;
    
    const success = await sendFriendInvite(searchResult.chat_id, inviteMessage);
    if (success) {
      setShowAddFriendModal(false);
      setSearchChatId('');
      setSearchResult(null);
      setInviteMessage('');
    }
  }, [searchResult, inviteMessage, sendFriendInvite]);

  const handlePublishFlow = useCallback((status: VerificationStatus | null) => {
    if (!status) {
      setPublishModalMode('prompt');
      setShowPublishModal(true);
      return;
    }

    const { team_leader_status: teamLeaderStatus } = status;

    if (teamLeaderStatus.is_leader) {
      setShowPublishModal(false);
      router.push('/publish-ad');
      return;
    }

    if (teamLeaderStatus.application_status === 'pending') {
      setShowPublishModal(false);
      Alert.alert('提示', '您的团队负责人已申请加入团队，待审核通过后即可发布广告');
      return;
    }

    setPublishError(null);
    setPublishModalMode('prompt');
    setShowPublishModal(true);
  }, [router]);


  // 初始加载订单数据
  useEffect(() => {
    loadSellOrders();
    loadBuyOrders();
  }, [loadSellOrders, loadBuyOrders]);

  // 加载我的广告列表
  const loadMyAds = useCallback(async () => {
    if (!currentAddress) {
      setAdsError('请先连接钱包');
      return;
    }

    setIsLoadingAds(true);
    setAdsError(null);

    try {
      const ads = await getMyAds(currentAddress, {
        status: 'all',
        limit: 50,
      });
      setMyAds(ads);
    } catch (error) {
      console.error('加载广告列表失败:', error);

      // 如果是团队长身份验证失败（403错误），静默处理，显示空状态
      if (error instanceof Error && (
        error.message.includes('团队长身份验证失败') ||
        error.message.includes('403') ||
        error.message.includes('Forbidden')
      )) {
        // 非团队长用户，设置为空数组，显示"暂无广告"状态
        setMyAds([]);
        setAdsError(null); // 不显示错误，只显示空状态
      } else {
        // 其他错误正常显示
        setAdsError(error instanceof Error ? error.message : '加载广告列表失败');
      }
    } finally {
      setIsLoadingAds(false);
    }
  }, [currentAddress]);

  // 处理切换广告状态（上架/下架）
  const handleToggleAdStatus = useCallback(async (ad: TeamLeaderAd) => {
    if (!currentAddress) {
      Alert.alert('错误', '请先连接钱包');
      return;
    }

    const isCurrentlyListed = ad.status === 'listed' || ad.status === 'partially_filled';
    const newStatus = isCurrentlyListed ? 'paused' : 'listed';
    const actionText = isCurrentlyListed ? '下架' : '上架';

    try {
      await updateAdStatus(currentAddress, ad.orderId, ad.orderType, newStatus);
      Alert.alert('成功', `广告已${actionText}`);
      // 刷新广告列表
      loadMyAds();
    } catch (error) {
      console.error(`${actionText}广告失败:`, error);
      Alert.alert('失败', error instanceof Error ? error.message : `${actionText}广告失败`);
    }
  }, [currentAddress, loadMyAds]);

  // 打开更多操作弹窗
  const handleOpenAdActions = useCallback((ad: TeamLeaderAd) => {
    setSelectedAd(ad);
    setShowAdActionsModal(true);
  }, []);

  // 关闭更多操作弹窗
  const handleCloseAdActions = useCallback(() => {
    setShowAdActionsModal(false);
    setSelectedAd(null);
  }, []);

  // 处理编辑广告
  const handleEditAd = useCallback(() => {
    if (!selectedAd) return;

    // 设置编辑订单和类型
    setEditingOrder(selectedAd.rawOrder);
    setEditingType(selectedAd.orderType);

    // 关闭更多操作弹窗，打开编辑弹窗
    handleCloseAdActions();
    setEditModalVisible(true);
  }, [selectedAd, handleCloseAdActions]);

  // 保存编辑
  const handleSaveEdit = useCallback(async (params: EditSellOrderParams | EditBuyOrderParams) => {
    if (!currentAddress || !editingOrder) return;

    try {
      if (editingType === 'sell') {
        await editSellOrder(currentAddress, editingOrder.id, params as EditSellOrderParams);
      } else {
        await editBuyOrder(currentAddress, editingOrder.id, params as EditBuyOrderParams);
      }

      setEditModalVisible(false);
      Alert.alert('成功', '广告已更新');

      // 刷新广告列表
      loadMyAds();
    } catch (error) {
      console.error('更新广告失败:', error);
      Alert.alert('失败', error instanceof Error ? error.message : '更新广告失败');
    }
  }, [currentAddress, editingOrder, editingType, loadMyAds]);

  // 处理分享广告
  const handleShareAd = useCallback(async () => {
    if (!selectedAd) return;

    handleCloseAdActions();

    // 生成分享文本
    const shareText = `${selectedAd.orderType === 'sell' ? '购买' : '卖出'} ${selectedAd.assetType} 用 ${selectedAd.fiatCurrency}\n价格: ¥${selectedAd.unitPrice.toFixed(2)}\n可用数量: ${selectedAd.availableAmount.toFixed(2)} ${selectedAd.assetType}`;

    // 复制到剪贴板
    await Clipboard.setStringAsync(shareText);
    Alert.alert('成功', '广告信息已复制到剪贴板');
  }, [selectedAd, handleCloseAdActions]);

  // 处理删除广告
  const handleDeleteAd = useCallback(() => {
    if (!selectedAd || !currentAddress) return;

    Alert.alert(
      '确认删除',
      '确定要删除这条广告吗？此操作不可撤销。',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAd(currentAddress, selectedAd.orderId, selectedAd.orderType);
              Alert.alert('成功', '广告已删除');
              handleCloseAdActions();
              // 刷新广告列表
              loadMyAds();
            } catch (error) {
              console.error('删除广告失败:', error);
              Alert.alert('失败', error instanceof Error ? error.message : '删除广告失败');
            }
          }
        }
      ]
    );
  }, [selectedAd, currentAddress, handleCloseAdActions, loadMyAds]);

  // 监听筛选条件变化，自动刷新当前标签页的数据
  useEffect(() => {
    if (activeTab === 'buy') {
      loadSellOrders();
    } else {
      loadBuyOrders();
    }
  }, [filters, activeTab, loadSellOrders, loadBuyOrders]);


  // 处理发布广告按钮点击，刷新验证状态
  useEffect(() => {
    if (!showAdContent) {
      return;
    }

    refreshVerificationStatus();
    loadMyAds(); // 加载广告列表
  }, [showAdContent, refreshVerificationStatus, loadMyAds]);

  // 处理发布广告按钮点击，根据验证状态处理发布流程
  useEffect(() => {
    if (!showPublishModal) {
      return;
    }

    if (publishModalMode !== 'loading') {
      return;
    }

    if (isLoadingVerification) {
      return;
    }

    if (verificationStatus) {
      handlePublishFlow(verificationStatus);
      return;
    }

    setPublishModalMode('prompt');
  }, [showPublishModal, publishModalMode, isLoadingVerification, verificationStatus, handlePublishFlow]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      if (activeTab === 'buy') {
        await loadSellOrders();
      } else {
        await loadBuyOrders();
      }
    } finally {
      setRefreshing(false);
    }
  }, [activeTab, loadSellOrders, loadBuyOrders]);

  const handleGoBack = useCallback(() => {
    router.back();
  }, [router]);

  const handlePlaceOrder = useCallback((orderId?: string, orderData?: PublicSellOrder | PublicBuyOrder) => {
    if (activeTab === 'buy') {
      if (orderId && orderData) {
        // 处理购买订单点击，导航到购买订单详情页，传递订单ID和订单数据
        const encodedOrderData = encodeURIComponent(JSON.stringify(orderData));
        router.push(`/merchant-certification-buy?orderId=${orderId}&orderData=${encodedOrderData}`);
      } else if (orderId) {
        router.push(`/merchant-certification-buy?orderId=${orderId}`);
      } else {
        router.push('/merchant-certification-buy');
      }
    } else {
      // 处理卖单点击，导航到卖单详情页
      if (orderId && orderData) {
        const encodedOrderData = encodeURIComponent(JSON.stringify(orderData));
        router.push(`/merchant-certification-sell?orderId=${orderId}&orderData=${encodedOrderData}`);
      } else if (orderId) {
        router.push(`/merchant-certification-sell?orderId=${orderId}`);
      } else {
        router.push('/merchant-certification-sell');
      }
    }
  }, [activeTab, router]);

  const handleBottomNavigation = useCallback(
    (key: NavKey) => {
      setActiveNav(key);
      // 根据导航键设置对应的内容显示状态
      setShowAdContent(key === 'ads');
      setShowOrderContent(key === 'orders');
      setShowProfileContent(key === 'profile');
      setShowChatContent(key === 'chat');
      // 注意：当key === 'c2c'时，所有标志都是false，会显示主C2C交易列表
      // 订单列表会通过OrderContent组件内部的useEffect自动刷新
    },
    [],
  );


  const handlePublishAdPress = useCallback(async () => {
    if (verificationStatus) {
      handlePublishFlow(verificationStatus);
      return;
    }

    if (isLoadingVerification) {
      setPublishModalMode('loading');
      setShowPublishModal(true);
      return;
    }

    setPublishModalMode('loading');
    setShowPublishModal(true);

    const latestStatus = await refreshVerificationStatus();

    if (!latestStatus) {
      setPublishModalMode('prompt');
      return;
    }

    handlePublishFlow(latestStatus);
  }, [verificationStatus, isLoadingVerification, refreshVerificationStatus, handlePublishFlow]);

  const currentState = activeTab === 'buy' ? sellState : buyState;

  const emptyMessage = useMemo(() => {
    if (currentState.isLoading) {
      return '加载中...';
    }

    if (currentState.error) {
      return currentState.error;
    }

    return '暂无订单';
  }, [currentState.isLoading, currentState.error]);

  const renderOrderCard = useCallback(
    (options: {
      id: string;
      avatarUrl?: string | null;
      fallbackInitial: string;
      name: string;
      statsText: string;
      timeText: string;
      priceValue: string;
      limitText: string;
      availableText: string;
      paymentText: string;
      buttonVariant: 'buy' | 'sell';
      buttonLabel: string;
      orderData?: PublicSellOrder | PublicBuyOrder;
    }) => {
      const {
        id,
        avatarUrl,
        fallbackInitial,
        name,
        statsText,
        timeText,
        priceValue,
        limitText,
        availableText,
        paymentText,
        buttonVariant,
        buttonLabel,
        orderData,
      } = options;

      return (
        <View key={id} style={styles.orderCard}>
          <View style={styles.cardHeader}>
            <View style={styles.cardHeaderLeft}>
              {avatarUrl ? (
                <Image source={{ uri: avatarUrl }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarInitial}>{fallbackInitial}</Text>
                </View>
              )}
              <View style={styles.headerInfo}>
                <Text style={styles.cardTitle}>{name}</Text>
                <Text style={styles.cardSubtitle}>{statsText}</Text>
              </View>
            </View>
            <View style={styles.headerRight}>
              <Ionicons name="time-outline" size={16} color="#9AA0A6" />
              <Text style={styles.timeText}>{timeText}</Text>
            </View>
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.priceSymbol}>{CURRENCY_SYMBOL}</Text>
            <Text style={styles.priceValue}>{priceValue}</Text>
            <Text style={styles.priceUnit}>/ Lif</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>限额</Text>
            <Text style={styles.detailValue}>{limitText}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>可用</Text>
            <Text style={styles.detailValue}>{availableText}</Text>
          </View>
          <View style={styles.bottomRow}>
            <View style={styles.paymentRow}>
              <Ionicons name="card-outline" size={14} color="#21C161" />
              <Text style={styles.paymentText}>{paymentText}</Text>
            </View>

            <TouchableOpacity
              style={[styles.actionButton, buttonVariant === 'buy' ? styles.buyButton : styles.sellButton]}
              onPress={() => handlePlaceOrder(id, orderData)}
            >
              <Text style={styles.actionButtonText}>{buttonLabel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }, [handlePlaceOrder]);

  const renderSellOrderCard = useCallback(
    (order: PublicSellOrder) =>
      renderOrderCard({
        id: order.id,
        avatarUrl: order.leader_avatar_url,
        fallbackInitial: getLeaderInitial(order.leader_name, order.leader_wallet),
        name: (order.leader_name || order.leader_wallet)?.replace(/-(用户|用户昵称)$/, ''),
        statsText: buildCompletionText(order.leader_stats.total_trades, order.leader_stats.completion_rate),
        timeText: formatMinutes(order.accept_timeout_minutes, 15),
        priceValue: trimDecimal(order.price_per_lif),
        limitText: formatLimitRange(order.min_trade_lif_amount, order.max_trade_lif_amount),
        availableText: formatCurrency(order.available_cny_amount),
        paymentText: formatPaymentMethods(order.payment_methods),
        buttonVariant: 'buy',
        buttonLabel: '购买',
        orderData: order,
      }),
    [renderOrderCard],
  );

  const renderBuyOrderCard = useCallback(
    (order: PublicBuyOrder) => {
      const leader = order.leader_info;
      const stats = leader.trade_stats;
      const totalTrades = stats.total_trades ?? leader.total_trades;
      const completionRate = stats.completion_rate ?? leader.completion_rate;

      return renderOrderCard({
        id: order.id,
        avatarUrl: leader.avatar_url,
        fallbackInitial: getLeaderInitial(leader.name, leader.wallet),
        name: (leader.name || leader.wallet)?.replace(/-(用户|用户昵称)$/, ''),
        statsText: buildCompletionText(totalTrades, completionRate),
        timeText: formatMinutes(order.accept_timeout_minutes, 15),
        priceValue: trimDecimal(order.price_per_lif),
        limitText: formatLimitRange(order.min_trade_lif_amount, order.max_trade_lif_amount),
        availableText: formatCurrency(order.available_cny_amount),
        paymentText: formatPaymentMethods(order.payment_methods),
        buttonVariant: 'sell',
        buttonLabel: '卖单',
        orderData: order,
      });
    },
    [renderOrderCard],
  );

  // 搜索图标组件
  const SearchIcon = () => (
    <Svg width="120" height="120" viewBox="0 0 120 120" fill="none">
      <Path d="M71.385 40.159C66.4818 40.0816 62.5479 36.0844 62.5479 31.1812C62.5479 26.277 66.4818 22.2809 71.385 22.2035C72.5135 22.2023 73.6314 22.4191 74.6779 22.8422C74.6615 22.6312 74.6533 22.418 74.6533 22.2035C74.6158 19.3418 76.1217 16.6816 78.5932 15.2402C81.0646 13.7988 84.1209 13.7988 86.5936 15.2402C89.065 16.6816 90.5697 19.3418 90.5334 22.2035C90.5346 23.2441 90.3354 24.2742 89.9463 25.2398C91.1779 24.4887 92.5936 24.0914 94.0361 24.0938C98.4389 24.1395 101.984 27.723 101.984 32.127C101.984 36.5297 98.4389 40.1133 94.0361 40.159H71.385Z" fill="url(#paint0_linear_679_617)" fillOpacity="0.13171"/>
      <Path d="M7.78368 91.2981C7.78368 91.2981 3.42431 72.4895 7.37821 69.2715C11.3309 66.0536 15.3071 73.0673 15.3071 73.0673C15.3071 73.0673 10.3044 56.0153 16.1884 54.3606C22.0724 52.7059 26.0837 69.8809 26.0837 69.8809C26.0837 69.8809 24.5673 58.7915 30.1665 57.7262C35.7657 56.6622 41.9474 78.0548 41.9474 78.0548L7.78368 91.2981Z" fill="url(#paint1_linear_679_617)"/>
      <Path d="M117.422 94.8047C117.422 99 111.373 103.024 100.603 105.991C89.8348 108.959 75.2297 110.625 60 110.625C44.7703 110.625 30.1652 108.959 19.3969 105.991C8.62734 103.024 2.57812 99 2.57812 94.8047C2.57812 90.6094 8.62734 86.5852 19.3969 83.618C30.1652 80.6508 44.7703 78.9844 60 78.9844C75.2297 78.9844 89.8348 80.6508 100.603 83.618C111.373 86.5852 117.422 90.6094 117.422 94.8047Z" fill="url(#paint2_linear_679_617)" fillOpacity="0.0617785"/>
      <Path d="M23.4399 76.0137C23.4399 76.0137 26.5735 84.1489 32.4142 79.9887C36.7665 77.768 38.0333 80.059 38.0333 80.059C38.0333 80.059 36.6071 77.5196 32.7153 79.1637C29.2255 72.7583 23.4399 76.0137 23.4399 76.0137Z" fill="url(#paint3_linear_679_617)" fillOpacity="0.2"/>
      <Path d="M10.3677 54.3318C10.3677 54.3318 11.7095 58.9924 15.1478 56.9709C17.6685 55.9514 18.2591 57.2826 18.2591 57.2826C18.2591 57.2826 17.5911 55.8061 15.3552 56.5279C13.7321 52.8084 10.3677 54.3318 10.3677 54.3318Z" fill="url(#paint4_linear_679_617)" fillOpacity="0.2"/>
      <Path d="M35.0767 37.2317C37.3958 37.2317 39.2767 39.1125 39.2767 41.4317V50.8641H30.8755V41.4317C30.8755 39.1125 32.7563 37.2317 35.0767 37.2317Z" fill="#D7DBE1"/>
      <Path d="M35.2842 37.2385C35.2842 37.2385 37.9982 37.4893 38.0768 42.8729C38.1541 48.2565 38.6205 76.7249 38.6205 76.7249C38.6205 76.7249 38.5092 83.0436 43.4627 82.6674C48.4162 82.2913 74.2537 81.0034 74.2537 81.0034L72.9857 47.9237C72.9857 47.9237 73.4205 37.6464 65.6193 37.2772C62.2959 37.2069 35.2842 37.2385 35.2842 37.2385Z" fill="url(#paint5_linear_679_617)"/>
      <Path d="M45.4722 82.4765C45.4722 82.4765 47.9249 82.5117 51.2647 77.3988C54.6034 72.2847 58.8292 76.3687 58.8292 76.3687L61.3499 81.6949L45.4722 82.4765Z" fill="#D7DBE1"/>
      <Path d="M56.1011 74.9495C56.1011 74.9495 60.7546 75.6151 60.3995 84.7416C69.9526 84.5987 94.2187 84.7416 94.2187 84.7416C94.2187 84.7416 93.9327 75.2307 87.9901 74.9495C82.0464 74.6682 56.1011 74.9495 56.1011 74.9495Z" fill="url(#paint6_linear_679_617)"/>
      <Path d="M92.9403 70.5003L91.6173 71.4613C91.1298 71.8152 90.4489 71.7074 90.0938 71.2199L88.0911 68.4624C87.7981 68.0605 87.8145 67.5109 88.1321 67.1277L86.1493 64.3995C82.5329 66.3624 78.0141 65.1941 75.804 61.723C73.5926 58.2519 74.4434 53.6628 77.7516 51.2148C81.0598 48.7679 85.6981 49.2964 88.37 52.4253C91.0419 55.5554 90.838 60.2183 87.9036 63.1023L89.8969 65.8456C90.3587 65.6628 90.886 65.8163 91.179 66.2195L93.1817 68.9769C93.5356 69.4644 93.4278 70.1453 92.9403 70.5003ZM80.6052 55.0292C79.2352 56.0253 78.9305 57.9425 79.9266 59.3136C80.9227 60.6835 82.8411 60.9882 84.211 59.9921C85.5821 58.996 85.8856 57.0788 84.8895 55.7078C83.8934 54.339 81.9762 54.0355 80.6052 55.0292Z" fill="url(#paint7_linear_679_617)"/>
      <Path d="M21.5767 33.6046C19.6126 33.6046 18.02 31.9804 18.02 29.9765C18.02 27.9726 19.6126 26.3484 21.5767 26.3484C22.029 26.3484 22.4778 26.4363 22.8974 26.6074C22.8903 26.5218 22.8868 26.4363 22.8868 26.3484C22.8646 25.1976 23.4657 24.123 24.4606 23.5406C25.4544 22.9582 26.6849 22.9582 27.6786 23.5406C28.6724 24.123 29.2735 25.1976 29.2513 26.3484C29.2524 26.7691 29.1728 27.1851 29.0169 27.5753C29.5091 27.273 30.0774 27.1125 30.6552 27.1125C32.4224 27.1488 33.8368 28.5914 33.8368 30.3585C33.8368 32.1257 32.4224 33.5683 30.6552 33.6046H21.5767Z" fill="url(#paint8_linear_679_617)" fillOpacity="0.2"/>
      <Path d="M45.1089 50.8418H66.0714C67.3651 50.8418 68.4151 51.8906 68.4151 53.1855C68.4151 54.4793 67.3651 55.5293 66.0714 55.5293H45.1089C43.8151 55.5293 42.7651 54.4793 42.7651 53.1855C42.7651 51.8906 43.8151 50.8418 45.1089 50.8418Z" fill="white"/>
      <Path d="M45.1089 60.2917H55.6558C56.9507 60.2917 57.9995 61.3406 57.9995 62.6355C57.9995 63.9292 56.9507 64.9792 55.6558 64.9792H45.1089C43.8151 64.9792 42.7651 63.9292 42.7651 62.6355C42.7651 61.3406 43.8151 60.2917 45.1089 60.2917Z" fill="white"/>
      <Defs>
        <LinearGradient id="paint0_linear_679_617" x1="82.2658" y1="14.1592" x2="82.2658" y2="40.159" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#2DADAD" stopOpacity="0.620342"/>
          <Stop offset="1" stopColor="white"/>
        </LinearGradient>
        <LinearGradient id="paint1_linear_679_617" x1="23.8338" y1="54.2483" x2="24.0611" y2="82.6284" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#F8F8F8" stopOpacity="0.71"/>
          <Stop offset="1" stopColor="#E2E7F2" stopOpacity="0"/>
        </LinearGradient>
        <LinearGradient id="paint2_linear_679_617" x1="60" y1="78.9844" x2="60" y2="99.1915" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#2DADAD" stopOpacity="0.620342"/>
          <Stop offset="1" stopColor="white"/>
        </LinearGradient>
        <LinearGradient id="paint3_linear_679_617" x1="30.7366" y1="75.1865" x2="30.7366" y2="81.1732" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#2DADAD" stopOpacity="0.620342"/>
          <Stop offset="1" stopColor="white"/>
        </LinearGradient>
        <LinearGradient id="paint4_linear_679_617" x1="14.3134" y1="54.0229" x2="14.3134" y2="57.4792" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#2DADAD" stopOpacity="0.620342"/>
          <Stop offset="1" stopColor="white"/>
        </LinearGradient>
        <LinearGradient id="paint5_linear_679_617" x1="54.7689" y1="37.2314" x2="54.7689" y2="82.6836" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#EAEEF2"/>
          <Stop offset="1" stopColor="#E1E6ED"/>
        </LinearGradient>
        <LinearGradient id="paint6_linear_679_617" x1="75.1599" y1="74.8245" x2="75.1599" y2="84.7416" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#EAEEF2"/>
          <Stop offset="1" stopColor="#E1E6ED"/>
        </LinearGradient>
        <LinearGradient id="paint7_linear_679_617" x1="83.9831" y1="49.6785" x2="83.9831" y2="71.6696" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#59DDAF"/>
          <Stop offset="1" stopColor="#26BA84"/>
        </LinearGradient>
        <LinearGradient id="paint8_linear_679_617" x1="25.9284" y1="23.1038" x2="25.9284" y2="33.6046" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#2DADAD" stopOpacity="0.620342"/>
          <Stop offset="1" stopColor="white"/>
        </LinearGradient>
      </Defs>
    </Svg>
  );


  // 广告内容组件
  const ExclamationIcon = () => (
    <View style={styles.exclamationContainer}>
      <Svg width="70" height="70" viewBox="0 0 75 75" fill="none">
        <Circle cx="37.5" cy="37.5" r="37.5" fill="url(#paint0_linear)" />
        <Circle cx="37.5" cy="37.5" r="29.5" fill="url(#paint1_linear)" />
        <Path d="M37.5 29L37.5 41" stroke="white" strokeWidth="4" strokeLinecap="square" />
        <Path d="M37.5 46V46.5" stroke="white" strokeWidth="4" strokeLinecap="square" />
        <Defs>
          <LinearGradient id="paint0_linear" x1="37.5" y1="0" x2="37.5" y2="75" gradientUnits="userSpaceOnUse">
            <Stop stopColor="#DCF3E1" />
            <Stop offset="1" stopColor="#DAF3E6" />
          </LinearGradient>
          <LinearGradient id="paint1_linear" x1="37.5" y1="8" x2="37.5" y2="67" gradientUnits="userSpaceOnUse">
            <Stop stopColor="#8BF177" />
            <Stop offset="1" stopColor="#18AD53" />
          </LinearGradient>
        </Defs>
      </Svg>
    </View>
  );

  // 添加广告按钮图标
  const AddAdIcon = () => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 12H17M11.5 7V17.5"
        stroke="#0A130F"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </Svg>
  );

  // 订单历史按钮图标
  const OrderHistoryIcon = () => (
    <Svg width="15" height="16" viewBox="0 0 15 16" fill="none">
      <Path
        d="M5 15H1V1H13V6"
        stroke="#0A130F"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <Circle
        cx="10.5"
        cy="11.5"
        r="3.75"
        stroke="black"
        strokeWidth="1.5"
      />
      <Path
        d="M10 10.5V11.7857H11.2857"
        stroke="#0A130F"
        strokeLinecap="square"
      />
    </Svg>
  );

  // 广告内容组件
  const AdContent = () => (
    <View style={styles.adPageContainer}>
      {/* 广告页面顶部栏 */}
      <View style={[styles.adHeader, { paddingTop: Math.max(insets.top, 20) }]}>
        <View style={styles.adHeaderLeft}>
          <TouchableOpacity style={styles.headerButton} onPress={() => setShowAdContent(false)}>
            <Ionicons name="chevron-back" size={22} color="#0A130F" />
          </TouchableOpacity>
        </View>
        <View style={styles.adHeaderCenter}>
          <Text style={styles.adHeaderTitle}>我的广告</Text>
        </View>
        <View style={styles.adHeaderRight}>
          <TouchableOpacity
            style={styles.headerIconButton}
            onPress={handlePublishAdPress}
          >
            <AddAdIcon />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerIconButton}
            onPress={() => Alert.alert('提示', '订单历史功能开发中')}
          >
            <OrderHistoryIcon />
          </TouchableOpacity>
        </View>
      </View>

      {/* 广告内容中心区域 */}
      <View style={[styles.adContentContainer, { paddingBottom: 90 + (insets?.bottom || 0) }]}>
        {isLoadingAds ? (
          <View style={styles.adLoadingContainer}>
            <ActivityIndicator size="large" color="#21C161" />
            <Text style={styles.loadingText}>加载中...</Text>
          </View>
        ) : adsError ? (
          <View style={styles.adContentCenter}>
            <Text style={styles.errorText}>{adsError}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={loadMyAds}>
              <Text style={styles.retryButtonText}>重试</Text>
            </TouchableOpacity>
          </View>
        ) : myAds.length === 0 ? (
          <View style={styles.adContentCenter}>
            <SearchIcon />
            <Text style={styles.noAdText}>暂无广告</Text>
            <TouchableOpacity style={styles.publishAdButton} onPress={handlePublishAdPress}>
              <Text style={styles.publishAdButtonText}>发布广告</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <ScrollView
            style={styles.adListContainer}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={loadMyAds} />
            }
          >
            {myAds.map((ad) => {
              // 判断广告是否启用
              const isEnabled = ad.status === 'listed' || ad.status === 'partially_filled';
              const isDisabled = ad.status === 'paused' || ad.status === 'expired';
              const isEnded = ad.status === 'completed' || ad.status === 'cancelled';

              // 根据状态确定颜色
              const titleColor = isEnabled ? '#22C55E' : (isDisabled ? '#F97316' : '#6B7280');
              const toggleBgColor = isEnabled ? '#22C55E' : '#E5E5E5';
              const togglePosition = isEnabled ? 20 : 2;

              return (
                <View key={ad.id} style={styles.adCard}>
                  {/* 顶部：标题和开关 */}
                  <View style={styles.adCardTop}>
                    <Text style={[styles.adTitle, { color: titleColor }]}>
                      {ad.orderType === 'sell' ? '购买' : '卖出'} {ad.assetType} 用 {ad.fiatCurrency}
                    </Text>
                    <TouchableOpacity
                      style={[styles.adToggle, { backgroundColor: toggleBgColor }]}
                      onPress={() => handleToggleAdStatus(ad)}
                      disabled={isEnded}
                    >
                      <View style={[
                        styles.adToggleCircle,
                        { transform: [{ translateX: togglePosition }] }
                      ]} />
                    </TouchableOpacity>
                  </View>

                  {/* 状态标签 */}
                  {!isEnabled && (
                    <View style={[
                      styles.adStatusTag,
                      { backgroundColor: isDisabled ? '#FFF7ED' : '#F3F4F6' }
                    ]}>
                      <Text style={[
                        styles.adStatusTagText,
                        { color: isDisabled ? '#F97316' : '#6B7280' }
                      ]}>
                        {ad.status === 'paused' ? '已下架' :
                         ad.status === 'expired' ? '已过期' :
                         ad.status === 'completed' ? '已完成' : '已取消'}
                      </Text>
                    </View>
                  )}

                  {/* 价格 */}
                  <Text style={styles.adPrice}>¥ {ad.unitPrice.toFixed(2)}</Text>

                  {/* 详细信息 */}
                  <View style={styles.adDetailsContainer}>
                    <View style={styles.adDetailRow}>
                      <Text style={styles.adDetailLabel}>交易总额</Text>
                      <Text style={styles.adDetailValue}>{ad.availableAmount.toFixed(2)} {ad.assetType}</Text>
                    </View>
                    <View style={styles.adDetailRow}>
                      <Text style={styles.adDetailLabel}>限额</Text>
                      <Text style={styles.adDetailValue}>
                        {ad.minLimit.toFixed(2)}-{ad.maxLimit.toFixed(2)} {ad.fiatCurrency}
                      </Text>
                    </View>
                    <View style={styles.adDetailRow}>
                      <Text style={styles.adDetailLabel}>转款方(FPS)</Text>
                      <TouchableOpacity
                        style={styles.adMenuButton}
                        onPress={() => handleOpenAdActions(ad)}
                      >
                        <Text style={styles.adMenuIcon}>⋮</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              );
            })}
          </ScrollView>
        )}
      </View>
    </View>
  );

  // 倒计时文本计算函数（性能优化：移到组件外部）
  const getCountdownText = (countdown: any, order: any, currentTime: number): string => {
    let remainingSeconds = countdown.remaining_seconds;
    
    // 如果没有remaining_seconds但有deadline，则计算剩余时间
    if ((remainingSeconds === undefined || remainingSeconds === null) && countdown.deadline) {
      const deadlineTime = new Date(countdown.deadline).getTime();
      remainingSeconds = Math.max(0, Math.floor((deadlineTime - currentTime) / 1000));
    }
    
    // 如果还是没有，尝试从订单的timeout字段计算
    if (remainingSeconds === undefined || remainingSeconds === null) {
      const type = countdown.type || '';
      let timeoutStr: string | null = null;
      
      if (type.includes('accept')) {
        timeoutStr = order.accept_timeout;
      } else if (type.includes('payment') || type.includes('pay')) {
        timeoutStr = order.payment_timeout;
      } else if (type.includes('confirm')) {
        timeoutStr = order.confirm_timeout;
      }
      
      if (timeoutStr) {
        const timeoutTime = new Date(timeoutStr).getTime();
        remainingSeconds = Math.max(0, Math.floor((timeoutTime - currentTime) / 1000));
      }
    }
    
    // 如果有剩余秒数，显示格式化的时间
    if (remainingSeconds !== undefined && remainingSeconds !== null && remainingSeconds >= 0) {
      const minutes = Math.floor(remainingSeconds / 60);
      const seconds = remainingSeconds % 60;
      return `剩余支付时间${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}秒`;
    }
    
    // 否则显示友好的提示文案
    const type = countdown.type || '';
    if (type.includes('accept')) {
      return '等待接单';
    } else if (type.includes('payment') || type.includes('pay')) {
      return '等待支付';
    } else if (type.includes('confirm')) {
      return '等待确认';
    }
    return '处理中';
  };

  // 订单项组件（性能优化：使用React.memo避免不必要的重渲染）
  const OrderItem = React.memo(({ order, currentTime, onPress }: {
    order: UserOrder;
    currentTime: number;
    onPress: () => void;
  }) => {
    const router = useRouter();

    return (
      <TouchableOpacity
        style={styles.orderItem}
        onPress={onPress}
      >
        {/* 订单头部 */}
        <View style={styles.orderItemHeader}>
          <Text style={styles.orderType}>{order.direction_label}</Text>
          {order.countdowns && order.countdowns.length > 0 && (
            <View style={styles.orderCountdownWrapper}>
              <Text style={styles.orderCountdown}>
                {getCountdownText(order.countdowns[0], order, currentTime)}
              </Text>
              <Svg width="8" height="12" viewBox="0 0 8 12" fill="none" style={{ marginLeft: 4 }}>
                <Path d="M1 1L6 6L1 11" stroke="#FF4D4F" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </Svg>
            </View>
          )}
        </View>

        {/* 订单详情 */}
        <View style={styles.orderDetailSection}>
          <View style={styles.orderDetailRow}>
            <Text style={styles.orderDetailLabel}>总金额</Text>
            <Text style={styles.orderCnyAmount}>¥{order.cny_amount}</Text>
          </View>
          <View style={styles.orderDetailRow}>
            <Text style={styles.orderDetailLabel}>单价</Text>
            <Text style={styles.orderDetailValue}>¥{order.price_per_asset}</Text>
          </View>
          <View style={styles.orderDetailRow}>
            <Text style={styles.orderDetailLabel}>数量</Text>
            <Text style={styles.orderDetailValue}>{order.asset_amount} {order.asset_symbol}</Text>
          </View>
          <View style={styles.orderDetailRow}>
            <Text style={styles.orderDetailLabel}>订单编号</Text>
            <View style={styles.orderNumberContainer}>
              <Text style={styles.orderDetailValue} numberOfLines={1}>{order.trade_no}</Text>
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation();
                  // 复制订单号
                }}
              >
                <Svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <Rect x="4" y="4" width="8" height="8" rx="1" stroke="#999" strokeWidth="1"/>
                  <Path d="M2 2H8C8.55228 2 9 2.44772 9 3V4" stroke="#999" strokeWidth="1"/>
                  <Path d="M2 9V3C2 2.44772 2.44772 2 3 2H4" stroke="#999" strokeWidth="1"/>
                </Svg>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* 订单底部 */}
        <View style={styles.orderItemFooter}>
          <TouchableOpacity
            style={styles.contactButton}
            onPress={(e) => {
              e.stopPropagation();
              if (order.chat) {
                router.push(`/C2C/chat-detail?tradeId=${order.chat.trade_id}&tradeType=${order.chat.trade_type}`);
              }
            }}
          >
            <View style={styles.contactButtonWrapper}>
              <Svg width="11" height="11" viewBox="0 0 11 11" fill="none">
                <Path d="M1 0.349609H10C10.359 0.349609 10.6504 0.641015 10.6504 1V9.03613C10.6504 9.56732 10.0478 9.87383 9.61816 9.56152L8.71875 8.9082C8.48802 8.74042 8.21009 8.65039 7.9248 8.65039H1C0.641015 8.65039 0.349609 8.35899 0.349609 8V1C0.349609 0.641015 0.641015 0.349609 1 0.349609Z" stroke="black" strokeWidth="0.7"/>
                <Path d="M3.30078 3H8.25078M3.30078 5H6.05078" stroke="#0A130F" strokeWidth="0.8"/>
              </Svg>
              <Text style={styles.contactButtonLabel}>{(order.leader_info?.name || '商家').replace(/-(用户|用户昵称)$/, '')}</Text>
            </View>
          </TouchableOpacity>
          <Text style={styles.orderTime}>
            {order.created_at ? (() => {
              const date = new Date(order.created_at);
              const year = date.getFullYear();
              const month = String(date.getMonth() + 1).padStart(2, '0');
              const day = String(date.getDate()).padStart(2, '0');
              const hours = date.getHours();
              const minutes = String(date.getMinutes()).padStart(2, '0');
              const period = hours >= 12 ? '下午' : '上午';
              const displayHours = hours > 12 ? hours - 12 : (hours === 0 ? 12 : hours);
              return `${year}/${month}/${day} ${period}${displayHours}:${minutes}`;
            })() : '--'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  }, (prevProps, nextProps) => {
    // 自定义比较函数：只有订单ID或currentTime的秒数变化时才重新渲染
    const prevSeconds = Math.floor(prevProps.currentTime / 1000);
    const nextSeconds = Math.floor(nextProps.currentTime / 1000);
    return prevProps.order.id === nextProps.order.id && prevSeconds === nextSeconds;
  });

  OrderItem.displayName = 'OrderItem';

  // 订单内容组件  
    const OrderContent = () => {
    const [activeOrderTab, setActiveOrderTab] = useState<'ongoing' | 'completed'>('ongoing');
    const [activeFilterTag, setActiveFilterTag] = useState<'all' | 'ongoing' | 'disputed'>('all');
    const [userOrders, setUserOrders] = useState<UserOrder[]>([]);
    const [isLoadingOrders, setIsLoadingOrders] = useState(false);
    const [orderError, setOrderError] = useState<string | null>(null);
    const [orderRefreshing, setOrderRefreshing] = useState(false);
    const [orderPagination, setOrderPagination] = useState<Pagination | null>(null);
    const [currentTime, setCurrentTime] = useState(new Date().getTime());
    
    // 缓存数据和防抖处理
    const orderCacheRef = useRef<Map<string, { data: UserOrder[]; pagination: Pagination; timestamp: number }>>(new Map());
    const loadTimerRef = useRef<NodeJS.Timeout | null>(null);
    const CACHE_DURATION = 30000; // 30秒缓存

    // 加载用户订单（优化版本，带缓存和防抖）
    const loadUserOrders = useCallback(async (page = 1, forceRefresh = false) => {
      if (!currentAddress) {
        setOrderError('请先连接钱包');
        return;
      }

      // 构建查询参数
      let statusGroup: 'all' | 'ongoing' | 'completed' | 'cancelled' | 'disputed' | undefined;
      if (activeFilterTag === 'all') {
        statusGroup = activeOrderTab;
      } else {
        statusGroup = activeFilterTag;
      }

      const params: FetchUserOrdersParams = {
        status_group: statusGroup,
        page,
        limit: DEFAULT_LIMIT,
      };

      // 生成缓存键
      const cacheKey = JSON.stringify({ address: currentAddress, params });
      
      // 检查缓存（非强制刷新时）
      if (!forceRefresh) {
        const cached = orderCacheRef.current.get(cacheKey);
        if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
          console.log('📦 使用缓存数据，缓存时间:', Date.now() - cached.timestamp, 'ms');
          setUserOrders(cached.data);
          setOrderPagination(cached.pagination);
          setIsLoadingOrders(false);
          return;
        }
      }

      setIsLoadingOrders(true);
      setOrderError(null);

      try {
        const startTime = performance.now();

        // 调用API获取用户订单
        const response = await fetchUserOrders(currentAddress, params);

        // 更新缓存
        orderCacheRef.current.set(cacheKey, {
          data: response.data,
          pagination: response.pagination,
          timestamp: Date.now(),
        });

        setUserOrders(response.data);
        setOrderPagination(response.pagination);

        const endTime = performance.now();
        console.log('📊 订单加载性能:', {
          总数: response.pagination.total,
          订单数: response.data.length,
          加载耗时: `${(endTime - startTime).toFixed(2)}ms`,
          筛选条件: params,
        });
      } catch (error) {
        console.error('Failed to load user orders:', error);
        if (error instanceof ApiError) {
          setOrderError(error.message);
        } else {
          setOrderError(error instanceof Error ? error.message : '获取订单失败');
        }
      } finally {
        setIsLoadingOrders(false);
      }
    }, [currentAddress, activeOrderTab, activeFilterTag]);

    // 刷新用户订单（强制刷新，不使用缓存）
    const handleOrderRefresh = useCallback(async () => {
      setOrderRefreshing(true);
      await loadUserOrders(1, true);
      setOrderRefreshing(false);
    }, [loadUserOrders]);

    // 防抖加载函数
    const debouncedLoadOrders = useCallback(() => {
      // 清除之前的定时器
      if (loadTimerRef.current) {
        clearTimeout(loadTimerRef.current);
      }
      
      // 设置新的定时器
      loadTimerRef.current = setTimeout(() => {
        console.log('Order content visible, loading orders...');
        loadUserOrders();
      }, 300); // 300ms 防抖
    }, [loadUserOrders]);

    // 刷新用户订单时调用加载用户订单函数
    useEffect(() => {
      if (showOrderContent) {
        debouncedLoadOrders();
      }
      
      return () => {
        if (loadTimerRef.current) {
          clearTimeout(loadTimerRef.current);
        }
      };
    }, [showOrderContent, debouncedLoadOrders]);

    // 监听页面是否可见，当页面重新可见时刷新订单列表
    useEffect(() => {
      if (!showOrderContent) {
        return; // 只在订单页面可见时监听
      }

      const subscription = AppState.addEventListener('change', (nextAppState) => {
        if (nextAppState === 'active') {
          console.log('App became active, refreshing orders...');
          loadUserOrders();
        }
      });

      return () => {
        subscription.remove();
      };
    }, [showOrderContent, loadUserOrders]);

    // 每秒更新当前时间，用于倒计时实时显示（性能优化：只在有倒计时订单时才启动定时器）
    useEffect(() => {
      const hasCountdowns = userOrders.some(order => order.countdowns && order.countdowns.length > 0);
      
      if (!hasCountdowns) {
        return; // 没有倒计时订单时不启动定时器
      }

      const timer = setInterval(() => {
        setCurrentTime(new Date().getTime());
      }, 1000);

      return () => clearInterval(timer);
    }, [userOrders]);

    return (
      <View style={styles.orderContentContainer}>
        {/* 订单页面顶部栏 */}
        <View style={[styles.orderHeader, { paddingTop: Math.max(insets.top, 20) }]}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => setShowOrderContent(false)}
          >
            <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <Path d="M15 18L9 12L15 6" stroke="#000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </Svg>
          </TouchableOpacity>
          <Text style={styles.orderTitle}>订单</Text>
          <TouchableOpacity style={styles.searchButton}>
            <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <Circle cx="11.9041" cy="11.1019" r="6.29788" stroke="#0A130F" strokeWidth="1.6"/>
              <Path d="M15.9741 16.7654L18.366 19.1572" stroke="#0A130F" strokeWidth="1.6" strokeLinecap="round"/>
            </Svg>
          </TouchableOpacity>
        </View>

        {/* 订单状态标签 */}
        <View style={styles.orderTabContainer}>
          <View style={styles.orderTabsWrapper}>
            {[
              { label: '未完成', value: 'ongoing' as const },
              { label: '已结束', value: 'completed' as const }
            ].map((tab) => (
              <TouchableOpacity
                key={tab.value}
                style={[
                  styles.orderTab,
                  activeOrderTab === tab.value && styles.activeOrderTab
                ]}
                onPress={() => setActiveOrderTab(tab.value)}
              >
                <Text style={[
                  styles.orderTabText,
                  activeOrderTab === tab.value && styles.activeOrderTabText
                ]}>
                  {tab.label}
                </Text>
                {activeOrderTab === tab.value && (
                  <View style={styles.orderTabIndicator} />
                )}
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity
            style={styles.filterIconButton}
            onPress={() => {
              console.log('筛选订单');
            }}
          >
            <Svg width="13" height="13" viewBox="0 0 13 13" fill="none">
              <Path d="M5.5 7V12.5L8 10V7L12 3V1H1V3L5.5 7Z" stroke="black" strokeLinejoin="round"/>
            </Svg>
          </TouchableOpacity>
        </View>

        {/* 交易类型筛选 */}
        <View style={styles.filterTagContainer}>
          {[
            { label: '全部', value: 'all' as const },
            { label: '进行中', value: 'ongoing' as const },
            { label: '申诉中', value: 'disputed' as const }
          ].map((tag) => (
            <TouchableOpacity
              key={tag.value}
              style={[
                styles.filterTag,
                activeFilterTag === tag.value && styles.activeFilterTag
              ]}
              onPress={() => setActiveFilterTag(tag.value)}
            >
              <Text style={[
                styles.filterTagText,
                activeFilterTag === tag.value && styles.activeFilterTagText
              ]}>
                {tag.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* 订单列表 */}
        {isLoadingOrders && userOrders.length === 0 ? (
          // 骨架屏：首次加载时显示
          <ScrollView style={styles.orderListContainer}>
            <View style={styles.orderListContent}>
              {[1, 2, 3].map((index) => (
                <View key={`skeleton-${index}`} style={styles.skeletonCard}>
                  <View style={styles.skeletonHeader}>
                    <View style={styles.skeletonBadge} />
                    <View style={styles.skeletonStatus} />
                  </View>
                  <View style={styles.skeletonDivider} />
                  <View style={styles.skeletonRow}>
                    <View style={styles.skeletonLabel} />
                    <View style={styles.skeletonValue} />
                  </View>
                  <View style={styles.skeletonRow}>
                    <View style={styles.skeletonLabel} />
                    <View style={styles.skeletonValue} />
                  </View>
                  <View style={styles.skeletonRow}>
                    <View style={styles.skeletonLabel} />
                    <View style={styles.skeletonValueLong} />
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>
        ) : orderError ? (
          <View style={styles.orderErrorContainer}>
            <Text style={styles.orderErrorText}>{orderError}</Text>
            <TouchableOpacity style={styles.orderRetryButton} onPress={() => loadUserOrders(1, true)}>
              <Text style={styles.orderRetryText}>重试加载</Text>
            </TouchableOpacity>
          </View>
        ) : userOrders.length === 0 ? (
          <View style={styles.orderEmptyContainer}>
            <Text style={styles.orderEmptyText}>暂无订单</Text>
          </View>
        ) : (
          <ScrollView
            style={styles.orderListContainer}
            refreshControl={
              <RefreshControl refreshing={orderRefreshing} onRefresh={handleOrderRefresh} />
            }
            removeClippedSubviews={true}
            maxToRenderPerBatch={10}
          >
            <View style={styles.orderListContent}>
              {userOrders.map((order) => (
                <OrderItem
                  key={order.id}
                  order={order}
                  currentTime={currentTime}
                  onPress={() => {
                    // 点击订单卡片打开订单详情
                    router.push(`/order-payment-detail?orderId=${order.id}`);
                  }}
                />
              ))}
              {isLoadingOrders && (
                <View style={styles.loadingMoreContainer}>
                  <ActivityIndicator size="small" color="#21C161" />
                  <Text style={styles.loadingMoreText}>加载中...</Text>
                </View>
              )}
            </View>
          </ScrollView>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {showAdContent ? (
          <AdContent />
        ) : showOrderContent ? (
          <OrderContent />
        ) : showProfileContent ? (
          <ProfileContent onPaymentMethodsPress={() => {
            console.log('点击了支付方式');
            router.push('/payment-methods');
          }} />
        ) : showChatContent ? (
          <>
            <View style={[styles.header, { paddingTop: Math.max(insets.top, 8), paddingBottom: 4 }]}>
              <View style={styles.headerLeft}>
                <TouchableOpacity style={styles.headerButton} onPress={handleGoBack}>
                  <Ionicons name="chevron-back" size={26} color="#0A130F" />
                </TouchableOpacity>
              </View>
              <View style={styles.headerCenter}>
                <Text style={styles.headerTitle}>消息</Text>
              </View>
              <View style={styles.headerRight}>
                <TouchableOpacity 
                  style={styles.headerButton}
                  onPress={() => setShowChatActionModal(true)}
                >
                  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <Circle cx="15.5" cy="12.5" r="7.7" fill="white" stroke="#0A130F" strokeWidth="1.6"/>
                    <Path d="M11.7222 12.5L19.2777 12.5" stroke="#0A130F" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                    <Path d="M15.5 8.72266L15.5 16.2782" stroke="#0A130F" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                  </Svg>
                </TouchableOpacity>
              </View>
            </View>
            <View style={[styles.chatContentWrapper, { paddingBottom: 120 + insets.bottom }]}>
              <ChatTab isDark={isDarkMode} />
            </View>
          </>
        ) : (
          <View style={{ flex: 1 }}>
            <View style={[styles.header, { paddingTop: Math.max(insets.top, 8), paddingBottom: 4 }]}>
              <View style={styles.headerLeft}>
                <TouchableOpacity style={styles.headerButton} onPress={handleGoBack}>
                  <Ionicons name="chevron-back" size={26} color="#0A130F" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>C2C</Text>
              </View>
            </View>

            <View style={styles.tabBar}>
              <TouchableOpacity
                style={[styles.tabItem, activeTab === 'buy' && styles.activeTabItem]}
                onPress={() => setActiveTab('buy')}
              >
                <Text style={[styles.tabText, activeTab === 'buy' && styles.activeTabText]}>买单</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tabItem, activeTab === 'sell' && styles.activeTabItem]}
                onPress={() => setActiveTab('sell')}
              >
                <Text style={[styles.tabText, activeTab === 'sell' && styles.activeTabText]}>卖单</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.filterRow}>
              <View style={styles.filterLeft}>
                {/* 币种筛选按钮 */}
                <TouchableOpacity 
                  style={[
                    styles.filterButton,
                    filters.currency && styles.filterButtonActive
                  ]}
                  onPress={() => {
                    setTempFilters(filters);
                    setShowCurrencyModal(true);
                  }}
                >
                  {filters.currency === 'LIF' ? (
                    <Image
                      source={require('@/assets/images/Mask group.png')}
                      style={{ width: 20, height: 20, marginRight: 6 }}
                      resizeMode="contain"
                    />
                  ) : filters.currency === 'USDT' ? (
                    <View style={[styles.filterCurrencyIcon, { backgroundColor: '#26A17B' }]}>
                      <Svg width="16" height="16" viewBox="0 0 32 32" fill="none">
                        <Path fillRule="evenodd" clipRule="evenodd" d="M18.1047 17.6479V17.6458C17.9868 17.6542 17.379 17.6902 16.023 17.6902C14.9403 17.6902 14.1782 17.6585 13.9102 17.6458V17.6489C9.74242 17.468 6.63161 16.7517 6.63161 15.8947C6.63161 15.0388 9.74242 14.3225 13.9102 14.1384V16.9358C14.1825 16.9549 14.9628 17.0004 16.0412 17.0004C17.3351 17.0004 17.9836 16.9475 18.1047 16.9369V14.1405C22.2639 14.3235 25.3672 15.0398 25.3672 15.8947C25.3672 16.7517 22.2639 17.4659 18.1047 17.6479ZM18.1047 13.8495V11.3462H23.9083V7.52881H8.10662V11.3462H13.9102V13.8485C9.19358 14.0622 5.64648 14.9848 5.64648 16.0894C5.64648 17.194 9.19358 18.1155 13.9102 18.3303V26.3523H18.1047V18.3282C22.8138 18.1145 26.3524 17.1929 26.3524 16.0894C26.3524 14.9859 22.8138 14.0643 18.1047 13.8495Z" fill="white" />
                      </Svg>
                    </View>
                  ) : (
                  <View style={styles.usdtIcon}>
                    <Text style={styles.usdtIconText}>T</Text>
                  </View>
                  )}
                  <Text style={[
                    styles.filterButtonText,
                    filters.currency && styles.filterButtonTextActive
                  ]}>
                    {filters.currency || 'USDT'}
                  </Text>
                  <Ionicons 
                    name="chevron-down" 
                    size={12} 
                    color={filters.currency ? "#26A17B" : "#666666"} 
                  />
                </TouchableOpacity>
                
                {/* 金额筛选按钮 */}
                <TouchableOpacity 
                  style={[
                    styles.filterButton,
                    filters.minAmount && styles.filterButtonActive
                  ]}
                  onPress={() => {
                    setTempFilters(filters);
                    setShowAmountModal(true);
                  }}
                >
                  <Text style={[
                    styles.filterButtonText,
                    filters.minAmount && styles.filterButtonTextActive
                  ]}>
                    {filters.minAmount 
                      ? `¥${filters.minAmount}${filters.maxAmount ? `-${filters.maxAmount}` : '+'}`
                      : '金额'
                    }
                  </Text>
                  <Ionicons 
                    name="chevron-down" 
                    size={12} 
                    color={filters.minAmount ? "#26A17B" : "#666666"} 
                  />
                </TouchableOpacity>
                
                {/* 支付方式筛选按钮 */}
                <TouchableOpacity 
                  style={[
                    styles.filterButton,
                    filters.paymentMethods.length > 0 && styles.filterButtonActive
                  ]}
                  onPress={() => {
                    setTempFilters(filters);
                    setShowPaymentModal(true);
                  }}
                >
                  <Text style={[
                    styles.filterButtonText,
                    filters.paymentMethods.length > 0 && styles.filterButtonTextActive
                  ]}>
                    {filters.paymentMethods.length === 0 
                      ? '支付方式'
                      : filters.paymentMethods.length === 1
                        ? filters.paymentMethods[0] === 'wechat' 
                          ? '微信'
                          : filters.paymentMethods[0] === 'alipay'
                            ? '支付宝'
                            : '银行卡'
                        : `${filters.paymentMethods.length}种方式`
                    }
                  </Text>
                  <Ionicons 
                    name="chevron-down" 
                    size={12} 
                    color={filters.paymentMethods.length > 0 ? "#26A17B" : "#666666"} 
                  />
                </TouchableOpacity>
              </View>
              <TouchableOpacity style={styles.filterIcon}>
                <FilterIcon />
              </TouchableOpacity>
            </View>

            <View style={styles.separator} />

            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={[styles.scrollContent, { paddingBottom: 120 + insets.bottom }]}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
              showsVerticalScrollIndicator={false}
            >
            {currentState.isLoading && currentState.data.length === 0 ? (
              <View style={styles.stateContainer}>
                <ActivityIndicator size="small" color="#21C161" />
                <Text style={styles.stateText}>加载中...</Text>
              </View>
            ) : currentState.data.length === 0 ? (
              <View style={styles.stateContainer}>
                <Text style={styles.stateText}>{emptyMessage}</Text>
                <TouchableOpacity style={styles.refreshButton} onPress={handleRefresh}>
                  <Text style={styles.refreshButtonText}>刷新</Text>
                </TouchableOpacity>
              </View>
            ) : activeTab === 'buy' ? (
              currentState.data.map((order) => renderSellOrderCard(order as PublicSellOrder))
            ) : (
              currentState.data.map((order) => renderBuyOrderCard(order as PublicBuyOrder))
            )}
            </ScrollView>
          </View>
        )}
      {/* 底部导航栏 */}
      <View style={[styles.bottomNav, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        {NAV_ITEMS.map((item) => {
          const isActive = activeNav === item.key;
          const IconComponent = NAV_ICON_MAP[item.key];

          return (
            <TouchableOpacity
              key={item.key}
              style={styles.bottomNavItem}
              onPress={() => handleBottomNavigation(item.key)}
              activeOpacity={0.85}
            >
              <IconComponent active={isActive} />
              <Text style={[styles.bottomNavLabel, isActive && styles.bottomNavLabelActive]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* 发布广告弹窗 */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={showPublishModal}
        onRequestClose={() => setShowPublishModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              {publishModalMode === 'loading' ? (
                <>
                  <ActivityIndicator size="small" color="#21C161" />
                  <Text style={styles.modalText}>正在校验资质...</Text>
                  {publishError ? (
                    <Text style={styles.modalErrorText}>{publishError}</Text>
                  ) : null}
                  <TouchableOpacity
                    style={styles.modalSecondaryButton}
                    onPress={() => setShowPublishModal(false)}
                  >
                    <Text style={styles.modalSecondaryButtonText}>取消</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <ExclamationIcon />
                  <Text style={styles.modalText}>请先申请成为认证广告方</Text>
                  {publishError ? (
                    <Text style={styles.modalErrorText}>{publishError}</Text>
                  ) : null}
                  <TouchableOpacity
                    style={styles.modalPrimaryButton}
                    onPress={() => {
                      setShowPublishModal(false);
                      router.push('/merchant-application');
                    }}
                  >
                    <Text style={styles.modalPrimaryButtonText}>去申请</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.modalSecondaryButton}
                    onPress={() => setShowPublishModal(false)}
                  >
                    <Text style={styles.modalSecondaryButtonText}>取消</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* 聊天操作弹窗 */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showChatActionModal}
        onRequestClose={() => setShowChatActionModal(false)}
      >
        <View style={styles.chatActionModalOverlay}>
          <TouchableOpacity 
            style={styles.chatActionModalBackdrop}
            activeOpacity={1}
            onPress={() => setShowChatActionModal(false)}
          />
          <View style={styles.chatActionModalContainer}>
            {/* 拖拽指示器 */}
            <View style={styles.chatActionModalHandle} />
            
            {/* 添加好友 */}
            <TouchableOpacity 
              style={styles.chatActionItem}
              onPress={() => {
                setShowChatActionModal(false);
                setShowAddFriendModal(true);
              }}
            >
              <View style={styles.chatActionIcon}>
                <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <Path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" stroke="#0A130F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <Circle cx="9" cy="7" r="4" stroke="#0A130F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <Path d="M22 21v-2a4 4 0 0 0-3-3.87" stroke="#0A130F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <Path d="M16 3.13a4 4 0 0 1 0 7.75" stroke="#0A130F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </Svg>
              </View>
              <Text style={styles.chatActionText}>添加好友</Text>
            </TouchableOpacity>

            {/* 邀请 */}
            <TouchableOpacity 
              style={styles.chatActionItem}
              onPress={() => {
                setShowChatActionModal(false);
                setShowInviteModal(true);
              }}
            >
              <View style={styles.chatActionIcon}>
                <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <Rect x="3" y="3" width="18" height="18" rx="2" ry="2" stroke="#0A130F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <Path d="M9 9h6v6H9z" stroke="#0A130F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <Path d="M9 1v6M15 1v6M9 17v6M15 17v6M1 9h6M17 9h6M1 15h6M17 15h6" stroke="#0A130F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </Svg>
              </View>
              <Text style={styles.chatActionText}>邀请</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* 添加好友弹窗 */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showAddFriendModal}
        onRequestClose={() => setShowAddFriendModal(false)}
      >
        <View style={styles.chatActionModalOverlay}>
          <TouchableOpacity 
            style={styles.chatActionModalBackdrop}
            activeOpacity={1}
            onPress={() => setShowAddFriendModal(false)}
          />
          <View style={styles.addFriendModalContainer}>
            {/* 拖拽指示器 */}
            <View style={styles.chatActionModalHandle} />
            
            {/* 标题 */}
            <View style={styles.addFriendHeader}>
              <Text style={styles.addFriendTitle}>添加好友</Text>
              <TouchableOpacity 
                style={styles.addFriendCloseButton}
                onPress={() => setShowAddFriendModal(false)}
              >
                <Ionicons name="close" size={24} color="#0A130F" />
              </TouchableOpacity>
            </View>

            {/* 搜索输入框 */}
            <View style={styles.addFriendSearchContainer}>
              <TextInput
                style={styles.addFriendSearchInput}
                placeholder="请输入Chat ID"
                placeholderTextColor="#9CA3AF"
                value={searchChatId}
                onChangeText={setSearchChatId}
                autoCapitalize="characters"
                returnKeyType="search"
                onSubmitEditing={handleAddFriend}
              />
              <TouchableOpacity 
                style={[styles.addFriendSearchButton, isSearching && styles.addFriendSearchButtonDisabled]}
                onPress={handleAddFriend}
                disabled={isSearching}
              >
                {isSearching ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="search" size={20} color="#FFFFFF" />
                )}
              </TouchableOpacity>
            </View>

            {/* 搜索结果 */}
            {searchResult && (
              <View style={styles.addFriendResultContainer}>
                <View style={styles.addFriendResultCard}>
                  <View style={styles.addFriendResultHeader}>
                    <Image 
                      source={{ uri: searchResult.avatar_url }} 
                      style={styles.addFriendResultAvatar}
                    />
                    <View style={styles.addFriendResultInfo}>
                      <Text style={styles.addFriendResultName}>{searchResult.display_name}</Text>
                      <Text style={styles.addFriendResultChatId}>Chat ID: {searchResult.chat_id}</Text>
                    </View>
                  </View>
                  
                  {/* 邀请消息输入 */}
                  <View style={styles.addFriendMessageContainer}>
                    <Text style={styles.addFriendMessageLabel}>邀请消息（可选）</Text>
                    <TextInput
                      style={styles.addFriendMessageInput}
                      placeholder="请输入邀请消息..."
                      placeholderTextColor="#9CA3AF"
                      value={inviteMessage}
                      onChangeText={setInviteMessage}
                      multiline
                      maxLength={100}
                    />
                    <Text style={styles.addFriendMessageCount}>{inviteMessage.length}/100</Text>
                  </View>

                  {/* 发送按钮 */}
                  <TouchableOpacity 
                    style={styles.addFriendSendButton}
                    onPress={handleSendInvite}
                  >
                    <Text style={styles.addFriendSendButtonText}>发送好友申请</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* 邀请弹窗 */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showInviteModal}
        onRequestClose={() => setShowInviteModal(false)}
      >
        <View style={styles.chatActionModalOverlay}>
          <TouchableOpacity 
            style={styles.chatActionModalBackdrop}
            activeOpacity={1}
            onPress={() => setShowInviteModal(false)}
          />
          <View style={styles.inviteModalContainer}>
            {/* 拖拽指示器 */}
            <View style={styles.chatActionModalHandle} />
            
            {/* 标题 */}
            <View style={styles.inviteHeader}>
              <Text style={styles.inviteTitle}>邀请好友</Text>
              <TouchableOpacity 
                style={styles.inviteCloseButton}
                onPress={() => setShowInviteModal(false)}
              >
                <Ionicons name="close" size={24} color="#0A130F" />
              </TouchableOpacity>
            </View>

            {/* 邀请内容 */}
            <View style={styles.inviteContent}>
              <View style={styles.inviteIconContainer}>
                <Svg width="64" height="64" viewBox="0 0 24 24" fill="none">
                  <Rect x="3" y="3" width="18" height="18" rx="2" ry="2" stroke="#0A130F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <Path d="M9 9h6v6H9z" stroke="#0A130F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <Path d="M9 1v6M15 1v6M9 17v6M15 17v6M1 9h6M17 9h6M1 15h6M17 15h6" stroke="#0A130F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </Svg>
              </View>
              
              <Text style={styles.inviteDescription}>
                邀请好友加入LifeChain，一起体验区块链社交
              </Text>
              
              <TouchableOpacity 
                style={styles.inviteShareButton}
                onPress={() => {
                  Alert.alert('分享邀请', '邀请链接已复制到剪贴板');
                  setShowInviteModal(false);
                }}
              >
                <Ionicons name="share" size={20} color="#FFFFFF" />
                <Text style={styles.inviteShareButtonText}>分享邀请</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* 币种选择弹窗 */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showCurrencyModal}
        onRequestClose={() => {
          setTempFilters(filters);
          setShowCurrencyModal(false);
        }}
      >
        <View style={styles.chatActionModalOverlay}>
          <TouchableOpacity 
            style={styles.chatActionModalBackdrop}
            activeOpacity={1}
            onPress={() => {
              setTempFilters(filters);
              setShowCurrencyModal(false);
            }}
          />
          <View style={styles.currencyModalContainer}>
            {/* 拖拽指示器 */}
            <View style={styles.chatActionModalHandle} />
            
            {/* 标题 */}
            <View style={styles.currencyModalHeader}>
              <Text style={styles.currencyModalTitle}>币种选择</Text>
              <TouchableOpacity 
                style={styles.currencyModalCloseButton}
                onPress={() => {
                  setTempFilters(filters);
                  setShowCurrencyModal(false);
                }}
              >
                <Ionicons name="close" size={24} color="#0A130F" />
              </TouchableOpacity>
            </View>
            
            {/* 币种选项 */}
            <View style={styles.currencyOptions}>
              <TouchableOpacity 
                style={[
                  styles.currencyOption,
                  tempFilters.currency === 'USDT' && styles.currencyOptionSelected
                ]}
                onPress={() => {
                  setTempFilters({ ...tempFilters, currency: 'USDT' });
                }}
              >
                <View style={[styles.currencyIcon, { backgroundColor: '#2EBD85', width: 40, height: 40, borderRadius: 20 }]}>
                  {/* USDT 图标 */}
                  <Svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                    <Path fillRule="evenodd" clipRule="evenodd" d="M18.1047 17.6479V17.6458C17.9868 17.6542 17.379 17.6902 16.023 17.6902C14.9403 17.6902 14.1782 17.6585 13.9102 17.6458V17.6489C9.74242 17.468 6.63161 16.7517 6.63161 15.8947C6.63161 15.0388 9.74242 14.3225 13.9102 14.1384V16.9358C14.1825 16.9549 14.9628 17.0004 16.0412 17.0004C17.3351 17.0004 17.9836 16.9475 18.1047 16.9369V14.1405C22.2639 14.3235 25.3672 15.0398 25.3672 15.8947C25.3672 16.7517 22.2639 17.4659 18.1047 17.6479ZM18.1047 13.8495V11.3462H23.9083V7.52881H8.10662V11.3462H13.9102V13.8485C9.19358 14.0622 5.64648 14.9848 5.64648 16.0894C5.64648 17.194 9.19358 18.1155 13.9102 18.3303V26.3523H18.1047V18.3282C22.8138 18.1145 26.3524 17.1929 26.3524 16.0894C26.3524 14.9859 22.8138 14.0643 18.1047 13.8495Z" fill="white" />
                  </Svg>
                </View>
                <Text style={[
                  styles.currencyOptionText,
                  tempFilters.currency === 'USDT' && styles.currencyOptionTextSelected
                ]}>USDT</Text>
                {tempFilters.currency === 'USDT' && (
                  <View style={styles.currencyCheckmark}>
                    <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                  </View>
                )}
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[
                  styles.currencyOption,
                  tempFilters.currency === 'LIF' && styles.currencyOptionSelected
                ]}
                onPress={() => {
                  setTempFilters({ ...tempFilters, currency: 'LIF' });
                }}
              >
                <Image
                  source={require('@/assets/images/Mask group.png')}
                  style={{ width: 40, height: 40, marginRight: 16 }}
                  resizeMode="contain"
                />
                <Text style={[
                  styles.currencyOptionText,
                  tempFilters.currency === 'LIF' && styles.currencyOptionTextSelected
                ]}>LIF</Text>
                {tempFilters.currency === 'LIF' && (
                  <View style={styles.currencyCheckmark}>
                    <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                  </View>
                )}
              </TouchableOpacity>
            </View>

            {/* 操作按钮 */}
            <View style={styles.currencyModalActions}>
              <TouchableOpacity 
                style={styles.currencyResetButton}
                onPress={() => {
                  setTempFilters({ ...tempFilters, currency: null });
                }}
              >
                <Text style={styles.currencyResetButtonText}>重置</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.currencyConfirmButton}
                onPress={() => {
                  setFilters(tempFilters);
                  setShowCurrencyModal(false);
                }}
              >
                <Text style={styles.currencyConfirmButtonText}>确定</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* 金额筛选弹窗 */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showAmountModal}
        onRequestClose={() => setShowAmountModal(false)}
      >
        <View style={styles.chatActionModalOverlay}>
          <TouchableOpacity 
            style={styles.chatActionModalBackdrop}
            activeOpacity={1}
            onPress={() => setShowAmountModal(false)}
          />
          <View style={styles.currencyModalContainer}>
            {/* 拖拽指示器 */}
            <View style={styles.chatActionModalHandle} />
            
            {/* 标题栏 */}
            <View style={styles.currencyModalHeader}>
              <Text style={styles.currencyModalTitle}>我要买</Text>
              <TouchableOpacity 
                style={styles.currencyModalCloseButton}
                onPress={() => {
                  setTempFilters(filters);
                  setShowAmountModal(false);
                }}
              >
                <Ionicons name="close" size={24} color="#0A130F" />
              </TouchableOpacity>
            </View>
            
            {/* 金额输入 */}
            <View style={styles.singleAmountInputContainer}>
              <View style={styles.singleAmountInputBox}>
                <TextInput
                  style={styles.singleAmountInput}
                  value={tempFilters.minAmount}
                  onChangeText={(text) => {
                    const validText = text.replace(/[^0-9.]/g, '');
                    setTempFilters({ ...tempFilters, minAmount: validText });
                  }}
                  placeholder="请输入金额"
                  placeholderTextColor="#999999"
                  keyboardType="decimal-pad"
                />
                <Text style={styles.amountCurrencyLabel}>CNY</Text>
              </View>
            </View>

            {/* 快捷金额按钮 */}
            <View style={styles.quickAmountGrid}>
              <TouchableOpacity 
                style={styles.quickAmountChip}
                onPress={() => setTempFilters({ ...tempFilters, minAmount: '100' })}
              >
                <Text style={styles.quickAmountChipText}>¥100</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.quickAmountChip}
                onPress={() => setTempFilters({ ...tempFilters, minAmount: '1000' })}
              >
                <Text style={styles.quickAmountChipText}>¥1千</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.quickAmountChip}
                onPress={() => setTempFilters({ ...tempFilters, minAmount: '10000' })}
              >
                <Text style={styles.quickAmountChipText}>¥1万</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.quickAmountChip}
                onPress={() => setTempFilters({ ...tempFilters, minAmount: '100000' })}
              >
                <Text style={styles.quickAmountChipText}>¥10万</Text>
              </TouchableOpacity>
            </View>

            {/* 操作按钮 */}
            <View style={styles.modalActionButtons}>
              <TouchableOpacity 
                style={styles.modalResetButton}
                onPress={() => {
                  setTempFilters({ ...tempFilters, minAmount: '', maxAmount: '' });
                }}
              >
                <Text style={styles.modalResetButtonText}>重置</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.modalConfirmButton}
                onPress={() => {
                  const min = parseFloat(tempFilters.minAmount);
                  const max = parseFloat(tempFilters.maxAmount);
                  
                  if (tempFilters.minAmount && isNaN(min)) {
                    Alert.alert('提示', '请输入有效的最小金额');
                    return;
                  }
                  
                  if (tempFilters.maxAmount && isNaN(max)) {
                    Alert.alert('提示', '请输入有效的最大金额');
                    return;
                  }
                  
                  if (min < 0 || max < 0) {
                    Alert.alert('提示', '金额不能为负数');
                    return;
                  }
                  
                  if (tempFilters.minAmount && tempFilters.maxAmount && min > max) {
                    Alert.alert('提示', '最小金额不能大于最大金额');
                    return;
                  }
                  
                  setFilters({ 
                    ...filters, 
                    minAmount: tempFilters.minAmount,
                    maxAmount: tempFilters.maxAmount 
                  });
                  setShowAmountModal(false);
                  console.log('金额筛选已应用:', { 
                    minAmount: tempFilters.minAmount, 
                    maxAmount: tempFilters.maxAmount 
                  });
                }}
              >
                <Text style={styles.modalConfirmButtonText}>确认</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* 支付方式筛选弹窗 */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showPaymentModal}
        onRequestClose={() => {
          setTempFilters(filters);
          setShowPaymentModal(false);
        }}
      >
        <View style={styles.chatActionModalOverlay}>
          <TouchableOpacity 
            style={styles.chatActionModalBackdrop}
            activeOpacity={1}
            onPress={() => {
              setTempFilters(filters);
              setShowPaymentModal(false);
            }}
          />
          <View style={styles.currencyModalContainer}>
            {/* 拖拽指示器 */}
            <View style={styles.chatActionModalHandle} />
            
            {/* 标题栏 */}
            <View style={styles.currencyModalHeader}>
              <View style={styles.paymentTitleRow}>
                <Text style={styles.currencyModalTitle}>支付方式</Text>
                <TouchableOpacity style={styles.paymentHelpButton}>
                  <Ionicons name="help-circle-outline" size={20} color="#666666" />
                </TouchableOpacity>
              </View>
              <TouchableOpacity 
                style={styles.currencyModalCloseButton}
                onPress={() => {
                  setTempFilters(filters);
                  setShowPaymentModal(false);
                }}
              >
                <Ionicons name="close" size={24} color="#0A130F" />
              </TouchableOpacity>
            </View>
            
            {/* 支付方式选项 */}
            <View style={styles.paymentOptionsGrid}>
              <TouchableOpacity 
                style={[
                  styles.paymentGridOption,
                  tempFilters.paymentMethods.length === 0 && styles.paymentGridOptionSelected
                ]}
                onPress={() => setTempFilters({ ...tempFilters, paymentMethods: [] })}
              >
                <Text style={[
                  styles.paymentGridOptionText,
                  tempFilters.paymentMethods.length === 0 && styles.paymentGridOptionTextSelected
                ]}>全部</Text>
                {tempFilters.paymentMethods.length === 0 && (
                  <View style={styles.paymentCheckmark}>
                    <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity 
                style={[
                  styles.paymentGridOption,
                  tempFilters.paymentMethods.includes('wechat') && styles.paymentGridOptionSelected
                ]}
                onPress={() => {
                  const methods = tempFilters.paymentMethods;
                  if (methods.includes('wechat')) {
                    setTempFilters({ ...tempFilters, paymentMethods: methods.filter(p => p !== 'wechat') });
                  } else {
                    setTempFilters({ ...tempFilters, paymentMethods: [...methods, 'wechat'] });
                  }
                }}
              >
                <Text style={[
                  styles.paymentGridOptionText,
                  tempFilters.paymentMethods.includes('wechat') && styles.paymentGridOptionTextSelected
                ]}>微信</Text>
                {tempFilters.paymentMethods.includes('wechat') && (
                  <View style={styles.paymentCheckmark}>
                    <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity 
                style={[
                  styles.paymentGridOption,
                  tempFilters.paymentMethods.includes('alipay') && styles.paymentGridOptionSelected
                ]}
                onPress={() => {
                  const methods = tempFilters.paymentMethods;
                  if (methods.includes('alipay')) {
                    setTempFilters({ ...tempFilters, paymentMethods: methods.filter(p => p !== 'alipay') });
                  } else {
                    setTempFilters({ ...tempFilters, paymentMethods: [...methods, 'alipay'] });
                  }
                }}
              >
                <Text style={[
                  styles.paymentGridOptionText,
                  tempFilters.paymentMethods.includes('alipay') && styles.paymentGridOptionTextSelected
                ]}>支付宝</Text>
                {tempFilters.paymentMethods.includes('alipay') && (
                  <View style={styles.paymentCheckmark}>
                    <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity 
                style={[
                  styles.paymentGridOption,
                  tempFilters.paymentMethods.includes('bank') && styles.paymentGridOptionSelected
                ]}
                onPress={() => {
                  const methods = tempFilters.paymentMethods;
                  if (methods.includes('bank')) {
                    setTempFilters({ ...tempFilters, paymentMethods: methods.filter(p => p !== 'bank') });
                  } else {
                    setTempFilters({ ...tempFilters, paymentMethods: [...methods, 'bank'] });
                  }
                }}
              >
                <Text style={[
                  styles.paymentGridOptionText,
                  tempFilters.paymentMethods.includes('bank') && styles.paymentGridOptionTextSelected
                ]}>银行储蓄卡</Text>
                {tempFilters.paymentMethods.includes('bank') && (
                  <View style={styles.paymentCheckmark}>
                    <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                  </View>
                )}
              </TouchableOpacity>
            </View>

            {/* 操作按钮 */}
            <View style={styles.modalActionButtons}>
              <TouchableOpacity 
                style={styles.modalResetButton}
                onPress={() => {
                  setTempFilters({ ...tempFilters, paymentMethods: [] });
                }}
              >
                <Text style={styles.modalResetButtonText}>重置</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.modalConfirmButton}
                onPress={() => {
                  setFilters({ ...filters, paymentMethods: tempFilters.paymentMethods });
                  setShowPaymentModal(false);
                  console.log('支付方式筛选已应用:', tempFilters.paymentMethods);
                }}
              >
                <Text style={styles.modalConfirmButtonText}>确认</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* 更多操作弹窗 */}
      <Modal
        visible={showAdActionsModal}
        transparent
        animationType="slide"
        onRequestClose={handleCloseAdActions}
      >
        <View style={styles.adActionsModalOverlay}>
          <TouchableOpacity
            style={styles.adActionsModalBackdrop}
            activeOpacity={1}
            onPress={handleCloseAdActions}
          />
          <View style={styles.adActionsModalContent}>
            {/* 标题栏 */}
            <View style={styles.adActionsModalHeader}>
              <Text style={styles.adActionsModalTitle}>更多操作</Text>
              <TouchableOpacity
                style={styles.adActionsModalClose}
                onPress={handleCloseAdActions}
              >
                <Text style={styles.adActionsModalCloseIcon}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* 编辑详情 */}
            <TouchableOpacity
              style={styles.adActionItem}
              onPress={handleEditAd}
            >
              <Svg width={20} height={20} viewBox="0 0 20 20" fill="none" style={styles.adActionIcon}>
                <Path
                  d="M14.166 2.5009c.221-.221.528-.344.845-.344.317 0 .624.123.845.344l1.478 1.478c.221.221.344.528.344.845 0 .317-.123.624-.344.845l-9.167 9.167-3.334.833.834-3.333 9.5-9.835z"
                  stroke="#0A130F"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <Path
                  d="M15.834 11.667v5c0 .442-.176.866-.488 1.179-.313.312-.737.488-1.179.488H4.167c-.442 0-.866-.176-1.179-.488-.312-.313-.488-.737-.488-1.179V6.667c0-.442.176-.866.488-1.179.313-.312.737-.488 1.179-.488h5"
                  stroke="#0A130F"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
              <Text style={styles.adActionItemText}>编辑详情</Text>
            </TouchableOpacity>

            {/* 分享广告 */}
            <TouchableOpacity
              style={styles.adActionItem}
              onPress={handleShareAd}
            >
              <Svg width={20} height={20} viewBox="0 0 20 20" fill="none" style={styles.adActionIcon}>
                <Path
                  d="M15 6.667c1.38 0 2.5-1.12 2.5-2.5S16.38 1.667 15 1.667s-2.5 1.12-2.5 2.5 1.12 2.5 2.5 2.5zM5 12.5c1.38 0 2.5-1.12 2.5-2.5S6.38 7.5 5 7.5 2.5 8.62 2.5 10s1.12 2.5 2.5 2.5zM15 18.333c1.38 0 2.5-1.12 2.5-2.5s-1.12-2.5-2.5-2.5-2.5 1.12-2.5 2.5 1.12 2.5 2.5 2.5z"
                  stroke="#0A130F"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <Path
                  d="M7.158 11.408l5.692 3.184M12.842 5.408L7.158 8.592"
                  stroke="#0A130F"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
              <Text style={styles.adActionItemText}>分享广告</Text>
            </TouchableOpacity>

            {/* 删除 */}
            <TouchableOpacity
              style={styles.adActionItem}
              onPress={handleDeleteAd}
            >
              <Svg width={20} height={20} viewBox="0 0 20 20" fill="none" style={styles.adActionIcon}>
                <Path
                  d="M2.5 5h15M6.667 5V3.333c0-.442.175-.866.488-1.178.312-.313.736-.489 1.178-.489h3.334c.442 0 .866.176 1.178.489.313.312.489.736.489 1.178V5m2.5 0v11.667c0 .442-.176.866-.489 1.178-.312.313-.736.489-1.178.489H5.833c-.442 0-.866-.176-1.178-.489-.313-.312-.489-.736-.489-1.178V5h11.667z"
                  stroke="#EF4444"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <Path
                  d="M8.333 9.167v5M11.667 9.167v5"
                  stroke="#EF4444"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
              <Text style={[styles.adActionItemText, styles.adActionItemTextDanger]}>删除</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* 编辑广告模态框 */}
      <EditAdModal
        visible={editModalVisible}
        order={editingOrder}
        orderType={editingType}
        onClose={() => setEditModalVisible(false)}
        onSave={handleSaveEdit}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  chatContentWrapper: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 40,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 40,
    justifyContent: 'flex-end',
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#0A130F',
  },
  tabBar: {
    flexDirection: 'row',
    marginLeft: 20,
    marginTop: 6,
    backgroundColor: '#F0F0F0',
    borderRadius: 16,
    padding: 2,
    width: 110,
    alignSelf: 'flex-start',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: 'transparent',
  },
  activeTabItem: {
    backgroundColor: '#000000',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#666666',
  },
  activeTabText: {
    color: '#FFFFFF',
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 20,
    marginTop: 12,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  filterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  separator: {
    height: 1,
    backgroundColor: '#E4E7EC',
    marginHorizontal: 20,
    marginBottom: 4,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    backgroundColor: '#F8F9FA',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  usdtIcon: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  usdtIconText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  filterCurrencyIcon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    marginRight: 6,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  filterButtonText: {
    fontSize: 13,
    color: '#495057',
    marginRight: 4,
    fontWeight: '500',
  },
  filterButtonActive: {
    backgroundColor: '#E8F5F2',
    borderWidth: 1,
    borderColor: '#26A17B',
  },
  filterButtonTextActive: {
    color: '#26A17B',
    fontWeight: '600',
  },
  filterIcon: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 4,
  },
  stateContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 80,
  },
  stateText: {
    marginTop: 12,
    fontSize: 13,
    color: '#7A8080',
  },
  refreshButton: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#21C161',
  },
  refreshButtonText: {
    color: '#21C161',
    fontSize: 13,
    fontWeight: '500',
  },
  orderCard: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginBottom: 1,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#F0F0F0',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerInfo: {
    marginLeft: 6,
    flexShrink: 1,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  cardSubtitle: {
    marginTop: 2,
    fontSize: 11,
    color: '#9AA0A6',
  },
  timeText: {
    marginLeft: 4,
    fontSize: 11,
    color: '#9AA0A6',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: 4,
    marginBottom: 4,
  },
  priceSymbol: {
    fontSize: 18,
    marginRight: 2,
    color: '#0A130F',
  },
  priceValue: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0A130F',
  },
  priceUnit: {
    fontSize: 13,
    marginLeft: 6,
    marginBottom: 4,
    color: '#9AA0A6',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  detailLabel: {
    fontSize: 12,
    color: '#7A8080',
    width: 32,
  },
  detailValue: {
    fontSize: 12,
    color: '#0A130F',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  paymentText: {
    marginLeft: 6,
    fontSize: 12,
    color: '#21C161',
  },
  actionButton: {
    paddingHorizontal: 20,
    paddingVertical: 5,
    borderRadius: 14,
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  buyButton: {
    backgroundColor: '#21C161',
  },
  sellButton: {
    backgroundColor: '#FF5D7A',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E6E8EC',
  },
  avatarPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E6E8EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 14,
    fontWeight: '600',
    color: '#616A78',
  },
  bottomNav: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  bottomNavItem: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomNavLabel: {
    marginTop: 4,
    fontSize: 11,
    color: '#7A8080',
  },
  bottomNavLabelActive: {
    color: '#21C161',
    fontWeight: '600',
  },
  // 广告页面样式
  adPageContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  adHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: 20,
    paddingBottom: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 0.5,
    borderBottomColor: '#f0f0f0',
    minHeight: 60,
  },
  adHeaderLeft: {
    flex: 1,
    alignItems: 'flex-start',
  },
  adHeaderCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adHeaderRight: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  adHeaderTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0a130f',
    textAlign: 'center',
  },
  // 广告鍐呭鏍峰�?  
    adContentContainer: {
    flex: 1,
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  adContentCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 40,
  },
  noAdText: {
    fontSize: 16,
    color: '#999999',
    marginTop: 20,
    marginBottom: 30,
  },
  publishAdButton: {
    backgroundColor: '#22c55e',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 25,
  },
  publishAdButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  headerIconButton: {
    padding: 8,
    marginLeft: 12,
  },
  adLoadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#999999',
  },
  errorText: {
    fontSize: 14,
    color: '#ff4d4f',
    marginBottom: 16,
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    backgroundColor: '#22c55e',
    borderRadius: 20,
  },
  retryButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  adListContainer: {
    flex: 1,
    width: '100%',
    backgroundColor: '#FFFFFF',
    paddingTop: 12,
  },
  adCard: {
    backgroundColor: '#F5F5F5',
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    padding: 16,
  },
  adCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  adTitle: {
    fontSize: 14,
    fontWeight: '500',
  },
  adToggle: {
    width: 44,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  adToggleCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  adStatusTag: {
    alignSelf: 'flex-start',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 8,
  },
  adStatusTagText: {
    fontSize: 12,
    color: '#92400E',
    fontWeight: '500',
  },
  adPrice: {
    fontSize: 32,
    fontWeight: '600',
    color: '#0A130F',
    marginBottom: 16,
  },
  adDetailsContainer: {
    gap: 8,
  },
  adDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  adDetailLabel: {
    fontSize: 13,
    color: '#6B7280',
  },
  adDetailValue: {
    fontSize: 13,
    color: '#0A130F',
    fontWeight: '400',
  },
  adMenuButton: {
    padding: 4,
  },
  adMenuIcon: {
    fontSize: 20,
    color: '#6B7280',
    fontWeight: '600',
  },
  // 更多操作弹窗样式
  adActionsModalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  adActionsModalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  adActionsModalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 20,
  },
  adActionsModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  adActionsModalTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0A130F',
  },
  adActionsModalClose: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adActionsModalCloseIcon: {
    fontSize: 20,
    color: '#6B7280',
    fontWeight: '400',
  },
  adActionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  adActionIcon: {
    marginRight: 12,
  },
  adActionItemText: {
    fontSize: 15,
    color: '#0A130F',
    fontWeight: '400',
  },
  adActionItemTextDanger: {
    color: '#EF4444',
  },
  // 订单页面样式
    orderContentContainer: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  orderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 0.5,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    padding: 8,
  },
  orderTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000000',
  },
  searchButton: {
    padding: 8,
  },
  orderTabContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 8,
    paddingBottom: 0,
    backgroundColor: '#ffffff',
  },
  orderTabsWrapper: {
    flexDirection: 'row',
    flex: 1,
  },
  orderTab: {
    paddingHorizontal: 12,
    paddingBottom: 12,
    marginRight: 20,
    position: 'relative',
  },
  filterIconButton: {
    padding: 4,
  },
  activeOrderTab: {
    borderBottomWidth: 0,
  },
  orderTabText: {
    fontSize: 17,
    color: '#999',
  },
  activeOrderTabText: {
    color: '#000000',
    fontWeight: '600',
  },
  orderTabIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: '#000000',
    borderRadius: 1.5,
  },
  filterTagContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: 8,
    backgroundColor: '#ffffff',
  },
  filterTag: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginRight: 10,
    borderRadius: 14,
    backgroundColor: '#F5F5F5',
  },
  activeFilterTag: {
    backgroundColor: '#000000',
  },
  filterTagText: {
    fontSize: 13,
    color: '#666',
  },
  activeFilterTagText: {
    color: '#ffffff',
    fontWeight: '500',
  },
  orderListContainer: {
    flex: 1,
    paddingHorizontal: 16,
    backgroundColor: '#F5F5F5',
  },
  orderItem: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 16,
    marginTop: 10,
    marginBottom: 6,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  orderItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  orderType: {
    fontSize: 15,
    fontWeight: '600',
    color: '#21C161',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  statusOngoing: {
    backgroundColor: '#FFF3E6',
  },
  statusCompleted: {
    backgroundColor: '#E6F7ED',
  },
  statusCancelled: {
    backgroundColor: '#F5F5F5',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#666',
  },
  orderCountdownWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  orderCountdown: {
    fontSize: 11,
    color: '#FF4D4F',
  },
  orderStatus: {
    fontSize: 14,
    color: '#ff6b35',
  },
  orderItemContent: {
    marginBottom: 12,
  },
  orderAmountSection: {
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  assetInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  assetAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000',
  },
  assetSymbol: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  assetTypeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: '#E8F5F2',
    borderRadius: 3,
  },
  assetTypeText: {
    fontSize: 10,
    color: '#26A17B',
    fontWeight: '600',
  },
  cnyAmount: {
    fontSize: 14,
    color: '#999',
  },
  orderDetailSection: {
    gap: 8,
    marginTop: 12,
  },
  orderDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  orderDetailLabel: {
    fontSize: 13,
    color: '#999',
    width: 70,
  },
  orderDetailValue: {
    fontSize: 13,
    color: '#000',
    flex: 1,
    textAlign: 'right',
  },
  orderCnyAmount: {
    fontSize: 18,
    color: '#000',
    fontWeight: '600',
    textAlign: 'right',
  },
  orderNumberContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'flex-end',
    gap: 4,
  },
  orderItemLeft: {
    flex: 1,
  },
  orderItemRight: {
    flex: 1,
    alignItems: 'flex-end',
  },
  orderLabel: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 4,
  },
  orderValue: {
    fontSize: 14,
    color: '#000000',
    marginBottom: 4,
  },
  orderNumber: {
    fontSize: 14,
    color: '#000000',
    marginBottom: 4,
  },
  orderItemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 0.5,
    borderTopColor: '#f0f0f0',
  },
  contactButton: {
    padding: 4,
  },
  contactButtonWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  contactButtonLabel: {
    fontSize: 13,
    color: '#666',
  },
  contactButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contactButtonText: {
    fontSize: 14,
    color: '#000000',
  },
  contactIcon: {
    width: 13,
    height: 13,
  },
  orderTime: {
    fontSize: 12,
    color: '#999',
  },
  // 鐠併垹宕熼崝鐘烘祰閻樿埖鈧焦鐗卞?
  orderLoadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  orderLoadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666666',
  },
  orderErrorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  orderErrorText: {
    fontSize: 14,
    color: '#E5484D',
    marginBottom: 16,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  orderRetryButton: {
    backgroundColor: '#21C161',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 20,
  },
  orderRetryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  orderEmptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  orderEmptyText: {
    fontSize: 14,
    color: '#999999',
  },
  // 订单列表内容容器
  orderListContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  // 加载更多指示器
  loadingMoreContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
  },
  loadingMoreText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#666666',
  },
  // 骨架屏样式
  skeletonCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    overflow: 'hidden',
  },
  skeletonHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  skeletonBadge: {
    width: 80,
    height: 24,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
  },
  skeletonStatus: {
    width: 100,
    height: 20,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
  },
  skeletonDivider: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginVertical: 12,
  },
  skeletonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  skeletonLabel: {
    width: 60,
    height: 16,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
  },
  skeletonValue: {
    width: 100,
    height: 16,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
  },
  skeletonValueLong: {
    width: 200,
    height: 16,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
  },
  // 弹窗样式
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 32,
    minHeight: 200,
  },
  modalContent: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  modalErrorText: {
    marginTop: 12,
    fontSize: 12,
    color: '#E5484D',
    lineHeight: 16,
    textAlign: 'center',
  },
  exclamationContainer: {
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalText: {
    fontSize: 16,
    color: '#333333',
    textAlign: 'center',
    marginBottom: 40,
  },
  modalPrimaryButton: {
    backgroundColor: '#000000',
    paddingHorizontal: 40,
    paddingVertical: 16,
    borderRadius: 30,
    marginBottom: 20,
    width: '90%',
    alignItems: 'center',
  },
  modalPrimaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '500',
  },
  modalSecondaryButton: {
    paddingHorizontal: 40,
    paddingVertical: 16,
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 30,
    width: '90%',
  },
  modalSecondaryButtonText: {
    color: '#333333',
    fontSize: 16,
    fontWeight: '400',
  },
  // 聊天操作弹窗样式
  chatActionModalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  chatActionModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  chatActionModalContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 40,
    minHeight: 160,
  },
  chatActionModalHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  chatActionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 4,
  },
  chatActionIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  chatActionText: {
    fontSize: 16,
    color: '#0A130F',
    fontWeight: '500',
  },
  // 添加好友弹窗样式
  addFriendModalContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 40,
    maxHeight: '80%',
  },
  addFriendHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  addFriendTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0A130F',
  },
  addFriendCloseButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addFriendSearchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  addFriendSearchInput: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    color: '#0A130F',
    marginRight: 12,
  },
  addFriendSearchButton: {
    width: 44,
    height: 44,
    backgroundColor: '#0A130F',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addFriendSearchButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  addFriendResultContainer: {
    marginTop: 20,
  },
  addFriendResultCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
  },
  addFriendResultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  addFriendResultAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
  },
  addFriendResultInfo: {
    flex: 1,
  },
  addFriendResultName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0A130F',
    marginBottom: 4,
  },
  addFriendResultChatId: {
    fontSize: 14,
    color: '#6B7280',
  },
  addFriendMessageContainer: {
    marginBottom: 16,
  },
  addFriendMessageLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#0A130F',
    marginBottom: 8,
  },
  addFriendMessageInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: '#0A130F',
    minHeight: 60,
    textAlignVertical: 'top',
  },
  addFriendMessageCount: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'right',
    marginTop: 4,
  },
  addFriendSendButton: {
    backgroundColor: '#0A130F',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addFriendSendButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  // 邀请弹窗样式
  inviteModalContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 40,
    minHeight: 300,
  },
  inviteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 32,
  },
  inviteTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0A130F',
  },
  inviteCloseButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteContent: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  inviteIconContainer: {
    marginBottom: 24,
  },
  inviteDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  inviteShareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0A130F',
    borderRadius: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  inviteShareButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  // 币种选择弹窗样式
  currencyModalContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: 40,
    minHeight: 200,
  },
  currencyModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  currencyModalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0A130F',
  },
  currencyModalCloseButton: {
    padding: 4,
  },
  currencyOptions: {
    gap: 16,
  },
  currencyOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    position: 'relative',
  },
  currencyOptionSelected: {
    backgroundColor: '#E8F5F2',
    borderWidth: 1,
    borderColor: '#26A17B',
  },
  currencyOptionTextSelected: {
    color: '#26A17B',
    fontWeight: '600',
  },
  currencyCheckmark: {
    position: 'absolute',
    top: 12,
    right: 16,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#26A17B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  currencyModalActions: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
    gap: 12,
  },
  currencyResetButton: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    paddingVertical: 14,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  currencyResetButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#495057',
  },
  currencyConfirmButton: {
    flex: 2,
    backgroundColor: '#26A17B',
    paddingVertical: 14,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  currencyConfirmButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  currencyIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  currencyIconText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  currencyOptionText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#0A130F',
  },
  // 金额筛选弹窗样式
  singleAmountInputContainer: {
    paddingBottom: 16,
  },
  singleAmountInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  singleAmountInput: {
    flex: 1,
    fontSize: 16,
    color: '#0A130F',
    padding: 0,
  },
  amountCurrencyLabel: {
    fontSize: 14,
    color: '#999999',
    fontWeight: '400',
  },
  quickAmountGrid: {
    flexDirection: 'row',
    gap: 12,
    paddingBottom: 24,
  },
  quickAmountChip: {
    flex: 1,
    paddingVertical: 12,
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickAmountChipText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#0A130F',
  },
  modalActionButtons: {
    flexDirection: 'row',
    paddingTop: 16,
    paddingBottom: 4,
    gap: 12,
  },
  modalResetButton: {
    flex: 1,
    paddingVertical: 14,
    backgroundColor: '#E5E7EB',
    borderRadius: 12,
    alignItems: 'center',
  },
  modalResetButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0A130F',
  },
  modalConfirmButton: {
    flex: 1,
    paddingVertical: 14,
    backgroundColor: '#26A17B',
    borderRadius: 12,
    alignItems: 'center',
  },
  modalConfirmButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  // 支付方式弹窗样式
  paymentTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  paymentHelpButton: {
    padding: 2,
  },
  paymentOptionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingBottom: 8,
  },
  paymentGridOption: {
    width: '48%',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  paymentGridOptionSelected: {
    backgroundColor: '#FFFFFF',
    borderColor: '#26A17B',
  },
  paymentGridOptionText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#0A130F',
  },
  paymentGridOptionTextSelected: {
    color: '#0A130F',
  },
  paymentCheckmark: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#26A17B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileContainer: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  profileTopBar: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  profileBackButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  profileHeader: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingBottom: 20,
    marginBottom: 12,
  },
  profileUserInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  profileAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E5E5E5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  profileAvatarText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#0A130F',
  },
  profileAvatarImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  profileNameContainer: {
    flex: 1,
  },
  profileNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  profileUserName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0A130F',
    marginRight: 8,
  },
  profileUserIdContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  profileUserId: {
    fontSize: 12,
    color: '#999999',
  },
  copyIcon: {
    marginLeft: 6,
  },
  profileEditButton: {
    padding: 4,
  },
  profileErrorContainer: {
    backgroundColor: '#FEF2F2',
    borderLeftWidth: 4,
    borderLeftColor: '#E5484D',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 12,
    borderRadius: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  profileErrorText: {
    fontSize: 12,
    color: '#E5484D',
    flex: 1,
    marginRight: 8,
  },
  profileRetryButton: {
    backgroundColor: '#E5484D',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  profileRetryText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  profileStatsCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    padding: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 0,
  },
  statItem: {
    flex: 1,
    alignItems: 'flex-start',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0A130F',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    color: '#999999',
    marginBottom: 12,
  },
  statSubValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0A130F',
    marginBottom: 4,
  },
  statSubLabel: {
    fontSize: 11,
    color: '#999999',
  },
  moreDataButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 16,
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  moreDataText: {
    fontSize: 14,
    color: '#0A130F',
    fontWeight: '500',
  },
  profileMenuContainer: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    borderRadius: 12,
    paddingVertical: 4,
  },
  profileMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  profileMenuItemLast: {
    borderBottomWidth: 0,
  },
  profileMenuText: {
    fontSize: 15,
    color: '#0A130F',
    marginLeft: 12,
    flex: 1,
  },
  profileMenuArrow: {
    marginLeft: 'auto',
  },
});

export default C2CScreen;
