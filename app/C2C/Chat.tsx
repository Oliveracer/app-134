import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';

import { ThemedText } from '@/components/ThemedText';
import { useWallet } from '@/contexts/WalletContext';

import { c2cApi, type ChatConversation, type ChatConversationRoomType } from '../C2C/_shared/api';
import { getChatApi, type Friend, type FriendInvitation } from '@/utils/chatApi';

interface ChatTabProps {
  isDark: boolean;
  onUnreadSummaryRefresh?: () => Promise<void> | void;
}

type ConversationListItem = {
  id: string;
  roomId: number;
  name: string;
  message: string;
  time: string;
  unreadCount: number;
  lastMessageId: number | null;
  tradeId: number | null;
  tradeType: ChatConversation['trade_type'];
  roomType: ChatConversationRoomType;
  roomUuid: string;
  participantType: ChatConversation['participant_type'];
  counterpartRole: ChatConversation['counterpart_role'];
  avatarUrl: string;
  raw: ChatConversation;
  isFriend?: boolean;
  friendWallet?: string;
  isInvitation?: boolean;
  invitationId?: number;
  invitationStatus?: 'pending' | 'accepted' | 'ignored';
};

const ACCENT_COLOR = '#16A34A';
const UNKNOWN_CONTACT_LABEL = '未知联系人';
const EMPTY_MESSAGE_LABEL = '暂无消息';
const TEXT_MESSAGE_PLACEHOLDER = '[空消息]';
const IMAGE_MESSAGE_PLACEHOLDER = '[图片]';
const FILE_MESSAGE_PLACEHOLDER = '[文件]';
const SYSTEM_MESSAGE_PLACEHOLDER = '[系统通知]';
const UNKNOWN_MESSAGE_PLACEHOLDER = '[未知消息]';
const YESTERDAY_LABEL = '昨天';
const UNKNOWN_ERROR_LABEL = '未知错误';
const SEARCH_PLACEHOLDER = '搜索';
const FILTER_ALL_LABEL = '全部';
const FILTER_UNREAD_LABEL = '未读';
const EMPTY_ERROR_TEXT = '加载会话失败，请下拉重试';
const EMPTY_NO_MATCH_TEXT = '未找到匹配的会话';
const DEFAULT_AVATAR_URL = 'https://life-mainnet.com/images/user.png';

const formatWalletAddress = (address?: string | null) => {
  if (!address) {
    return UNKNOWN_CONTACT_LABEL;
  }
  const trimmed = address.trim();
  if (!trimmed) {
    return UNKNOWN_CONTACT_LABEL;
  }
  if (trimmed.length <= 10) {
    return trimmed;
  }
  return `${trimmed.slice(0, 6)}...${trimmed.slice(-4)}`;
};

const formatDisplayName = (conversation: ChatConversation) => {
  const displayName = conversation.counterpart_display_name?.trim();
  if (displayName) {
    return displayName;
  }
  return formatWalletAddress(conversation.counterpart_wallet);
};

const formatLastMessage = (message: ChatConversation['last_message']) => {
  if (!message) {
    return EMPTY_MESSAGE_LABEL;
  }

  switch (message.message_type) {
    case 'text':
      return message.content?.trim() || TEXT_MESSAGE_PLACEHOLDER;
    case 'image':
      return IMAGE_MESSAGE_PLACEHOLDER;
    case 'file':
      return FILE_MESSAGE_PLACEHOLDER;
    case 'system':
      return message.content?.trim() || SYSTEM_MESSAGE_PLACEHOLDER;
    default:
      return message.content?.trim() || UNKNOWN_MESSAGE_PLACEHOLDER;
  }
};

const formatMessageTime = (timestamp?: string | null) => {
  if (!timestamp) {
    return '';
  }

  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const now = new Date();
  const diffTime = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return date.toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  if (diffDays === 1) {
    return YESTERDAY_LABEL;
  }

  if (diffDays > 1 && diffDays < 7) {
    return `${diffDays}澶╁墠`;
  }

  return date.toLocaleDateString('zh-CN', {
    month: 'short',
    day: 'numeric',
  });
};

const formatUnreadCount = (value: number) => {
  if (value <= 0) {
    return '';
  }
  if (value > 99) {
    return '99+';
  }
  return String(value);
};

export const ChatTab: React.FC<ChatTabProps> = ({ isDark, onUnreadSummaryRefresh }) => {
  const router = useRouter();
  const { currentAddress } = useWallet();

  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'unread'>('all');
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [receivedInvitations, setReceivedInvitations] = useState<FriendInvitation[]>([]);
  const [sentInvitations, setSentInvitations] = useState<FriendInvitation[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showFriendsList, setShowFriendsList] = useState(false);
  const [showInvitationsList, setShowInvitationsList] = useState(false);

  const fetchConversations = useCallback(
    async (options?: { refreshing?: boolean }) => {
      if (!currentAddress) {
        setConversations([]);
        return;
      }

      const isRefreshing = options?.refreshing ?? false;
      if (isRefreshing) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        setError(null);
        const response = await c2cApi.getChatConversations({
          walletAddress: currentAddress,
          role: 'both',
          page: 1,
          limit: 50,
        });

        const data = response.data?.data ?? [];
        setConversations(data);

        if (onUnreadSummaryRefresh) {
          Promise.resolve(onUnreadSummaryRefresh()).catch(err => {
            console.error('Failed to refresh chat unread summary', err);
          });
        }
      } catch (err) {
        console.error('Failed to fetch chat conversations', err);
        setError(err instanceof Error ? err.message : UNKNOWN_ERROR_LABEL);
        setConversations([]);
      } finally {
        if (isRefreshing) {
          setRefreshing(false);
        } else {
          setLoading(false);
        }
      }
    },
    [currentAddress, onUnreadSummaryRefresh],
  );

  const fetchFriends = useCallback(async () => {
    if (!currentAddress) {
      setFriends([]);
      return;
    }

    try {
      const chatApi = getChatApi(currentAddress);
      const friendsList = await chatApi.getFriends();
      setFriends(friendsList);
    } catch (err) {
      console.error('Failed to fetch friends', err);
      setFriends([]);
    }
  }, [currentAddress]);

  const fetchInvitations = useCallback(async () => {
    if (!currentAddress) {
      setReceivedInvitations([]);
      setSentInvitations([]);
      return;
    }

    try {
      const chatApi = getChatApi(currentAddress);
      const [received, sent] = await Promise.all([
        chatApi.getFriendInvitations('received'),
        chatApi.getFriendInvitations('sent')
      ]);
      setReceivedInvitations(received);
      setSentInvitations(sent);
    } catch (err) {
      console.error('Failed to fetch invitations', err);
      setReceivedInvitations([]);
      setSentInvitations([]);
    }
  }, [currentAddress]);

  const handleInvitationResponse = useCallback(async (inviteId: number, action: 'accept' | 'ignore') => {
    if (!currentAddress) return;

    try {
      const chatApi = getChatApi(currentAddress);
      await chatApi.respondFriendInvite(inviteId, action);
      
      // 刷新邀请列表
      await fetchInvitations();
      // 刷新好友列表
      await fetchFriends();
      
      // 显示成功提示
      const actionText = action === 'accept' ? '接受' : '拒绝';
      // 这里可以添加成功提示
    } catch (err) {
      console.error('Failed to respond to invitation', err);
      // 这里可以添加错误提示
    }
  }, [currentAddress, fetchInvitations, fetchFriends]);

  useFocusEffect(
    useCallback(() => {
      fetchConversations();
      fetchFriends();
      fetchInvitations();
    }, [fetchConversations, fetchFriends, fetchInvitations]),
  );

  const unreadConversationCount = useMemo(
    () => conversations.filter(conversation => conversation.unread_count > 0).length,
    [conversations],
  );

  const mappedConversations = useMemo<ConversationListItem[]>(() => {
    return conversations.map(conversation => {
      const timeSource =
        conversation.last_message?.created_at ?? conversation.updated_at ?? conversation.created_at;

      return {
        id: String(conversation.room_id),
        roomId: conversation.room_id,
        name: formatDisplayName(conversation),
        message: formatLastMessage(conversation.last_message),
        time: formatMessageTime(timeSource),
        unreadCount: conversation.unread_count,
        lastMessageId: conversation.last_message?.id ?? null,
        tradeId: conversation.trade_id ?? null,
        tradeType: conversation.trade_type,
        roomType: conversation.room_type,
        roomUuid: conversation.room_uuid,
        participantType: conversation.participant_type,
        counterpartRole: conversation.counterpart_role,
        avatarUrl: conversation.counterpart_avatar_url || DEFAULT_AVATAR_URL,
        raw: conversation,
      };
    });
  }, [conversations]);

  const markConversationAsRead = useCallback(
    async (conversation: ChatConversation) => {
      if (!currentAddress) {
        return;
      }

      const lastMessageId = conversation.last_message?.id;
      if (lastMessageId === undefined || lastMessageId === null) {
        return;
      }

      try {
        if (conversation.room_type === 'trade') {
          const tradeId = conversation.trade_id;
          const tradeType = conversation.trade_type;
          if (!tradeId || tradeType === 'direct' || !tradeType) {
            return;
          }

          await c2cApi.markChatConversationAsRead({
            roomType: 'trade',
            walletAddress: currentAddress,
            tradeId,
            tradeType,
            lastMessageId,
          });
        } else {
          await c2cApi.markChatConversationAsRead({
            roomType: 'direct',
            walletAddress: currentAddress,
            roomId: conversation.room_id,
            roomUuid: conversation.room_uuid,
            lastMessageId,
          });
        }
      } catch (err) {
        console.error('Failed to mark chat conversation as read', err);
      }
    },
    [currentAddress],
  );

  const filteredConversations = useMemo(() => {
    if (showInvitationsList) {
      // 显示好友申请列表
      const invitationsList = receivedInvitations.map(invitation => ({
        id: `invitation-${invitation.id}`,
        roomId: 0,
        name: invitation.counterpart.display_name || invitation.counterpart.username || formatWalletAddress(invitation.counterpart.wallet_address),
        message: invitation.message || '好友申请',
        time: invitation.created_at,
        unreadCount: 0,
        lastMessageId: null,
        tradeId: null,
        tradeType: 'direct' as const,
        roomType: 'direct' as const,
        roomUuid: '',
        participantType: 'user' as const,
        counterpartRole: 'user' as const,
        avatarUrl: invitation.counterpart.avatar_url || DEFAULT_AVATAR_URL,
        raw: null as any,
        isInvitation: true,
        invitationId: invitation.id,
        invitationStatus: invitation.status,
      }));

      const trimmedQuery = query.trim().toLowerCase();
      if (!trimmedQuery) {
        return invitationsList;
      }

      return invitationsList.filter(item => item.name.toLowerCase().includes(trimmedQuery));
    }

    if (showFriendsList) {
      // 显示好友列表
      const friendsList = friends.map(friend => ({
        id: `friend-${friend.wallet_address}`,
        roomId: 0,
        name: friend.display_name || friend.username || formatWalletAddress(friend.wallet_address),
        message: '点击开始聊天',
        time: '',
        unreadCount: 0,
        lastMessageId: null,
        tradeId: null,
        tradeType: 'direct' as const,
        roomType: 'direct' as const,
        roomUuid: '',
        participantType: 'user' as const,
        counterpartRole: 'user' as const,
        avatarUrl: friend.avatar_url || DEFAULT_AVATAR_URL,
        raw: null as any,
        isFriend: true,
        friendWallet: friend.wallet_address,
      }));

      const trimmedQuery = query.trim().toLowerCase();
      if (!trimmedQuery) {
        return friendsList;
      }

      return friendsList.filter(item => item.name.toLowerCase().includes(trimmedQuery));
    }

    // 显示聊天列表
    const baseList =
      activeFilter === 'all'
        ? mappedConversations
        : mappedConversations.filter(item => item.unreadCount > 0);

    const trimmedQuery = query.trim().toLowerCase();
    if (!trimmedQuery) {
      return baseList;
    }

    return baseList.filter(item => item.name.toLowerCase().includes(trimmedQuery));
  }, [activeFilter, mappedConversations, query, showFriendsList, showInvitationsList, friends, receivedInvitations]);

  const backgroundColor = isDark ? '#0B1014' : '#FFFFFF';
  const dividerColor = isDark ? '#1E293B' : '#F1F3F5';
  const primaryText = isDark ? '#E2E8F0' : '#111827';
  const secondaryText = isDark ? '#9CA3AF' : '#8F97A4';
  const tertiaryText = isDark ? '#64748B' : '#B0B6C2';
  const placeholderColor = isDark ? '#586274' : '#B7BDC9';
  const searchBackground = isDark ? '#111827' : '#F5F6F7';

  const handleConversationPress = useCallback(
    async (item: ConversationListItem) => {
      if (!currentAddress) {
        return;
      }

      // 如果是好友申请，处理申请
      if (item.isInvitation && item.invitationId) {
        // 这里可以显示一个弹窗让用户选择接受或拒绝
        // 暂时直接接受申请
        await handleInvitationResponse(item.invitationId, 'accept');
        return;
      }

      // 如果是好友，先创建直聊房间
      if (item.isFriend && item.friendWallet) {
        try {
          const chatApi = getChatApi(currentAddress);
          const room = await chatApi.createDirectRoom(item.friendWallet);
          
          router.push({
            pathname: '/C2C/chat-detail',
            params: {
              id: `direct-${room.room_id}`,
              name: item.name,
              roomType: 'direct',
              roomUuid: room.room_uuid,
              tradeType: 'direct',
              tradeId: undefined,
              participantType: room.participant_type,
              counterpartRole: room.counterpart_role,
              avatarUrl: item.avatarUrl,
            },
          });
        } catch (error) {
          console.error('Failed to create direct room:', error);
          // 如果创建房间失败，可以显示错误提示
        }
        return;
      }

      // 原有的聊天逻辑
      if (item.unreadCount > 0) {
        const optimisticReadAt = new Date().toISOString();
        setConversations(prev =>
          prev.map(conversation => {
            if (conversation.room_id !== item.roomId) {
              return conversation;
            }
            if (conversation.unread_count <= 0) {
              return conversation;
            }
            return {
              ...conversation,
              unread_count: 0,
              last_read_message_id: conversation.last_message?.id ?? conversation.last_read_message_id,
              last_read_at: optimisticReadAt,
            };
          }),
        );

        if (item.lastMessageId !== null) {
          void markConversationAsRead(item.raw);
        }

        if (onUnreadSummaryRefresh) {
          Promise.resolve(onUnreadSummaryRefresh()).catch(err => {
            console.error('Failed to refresh chat unread summary', err);
          });
        }
      }

      router.push({
        pathname: '/C2C/chat-detail',
        params: {
          id: item.id,
          name: item.name,
          roomType: item.roomType,
          roomUuid: item.roomUuid,
          tradeType: item.tradeType,
          tradeId: item.tradeId !== null ? String(item.tradeId) : undefined,
          participantType: item.participantType,
          counterpartRole: item.counterpartRole,
          avatarUrl: item.avatarUrl,
        },
      });
    },
    [currentAddress, markConversationAsRead, onUnreadSummaryRefresh, router, handleInvitationResponse],
  );

  const renderConversation = useCallback(
    ({ item }: { item: ConversationListItem }) => (
      <TouchableOpacity
        style={[chatStyles.conversationRow, { borderBottomColor: dividerColor }]}
        activeOpacity={0.8}
        onPress={() => handleConversationPress(item)}
      >
        <View style={[chatStyles.avatarWrapper, { backgroundColor: isDark ? '#1F2937' : '#E5E7EB' }]}>
          <Image source={{ uri: item.avatarUrl }} style={chatStyles.avatarImage} contentFit="cover" />
        </View>
        <View style={chatStyles.conversationInfo}>
          <ThemedText style={[chatStyles.conversationName, { color: primaryText }]} numberOfLines={1}>
            {item.name}
          </ThemedText>
          <ThemedText style={[chatStyles.conversationMessage, { color: secondaryText }]} numberOfLines={1}>
            {item.message}
          </ThemedText>
        </View>
        <View style={chatStyles.conversationMeta}>
          <ThemedText style={[chatStyles.conversationTime, { color: tertiaryText }]}>{item.time}</ThemedText>
          {item.unreadCount > 0 ? (
            <View style={[chatStyles.unreadBadge, { backgroundColor: ACCENT_COLOR }]}>
              <ThemedText style={chatStyles.unreadBadgeText}>{formatUnreadCount(item.unreadCount)}</ThemedText>
            </View>
          ) : null}
        </View>
      </TouchableOpacity>
    ),
    [dividerColor, handleConversationPress, isDark, primaryText, secondaryText, tertiaryText],
  );

  return (
    <View style={[chatStyles.container, { backgroundColor }]}>
      <View style={chatStyles.searchWrapper}>
        <View style={[chatStyles.searchBar, { backgroundColor: searchBackground }]}>
          <Ionicons name="search" size={18} color={placeholderColor} />
          <TextInput
            style={[chatStyles.searchInput, { color: primaryText }]}
            placeholder={SEARCH_PLACEHOLDER}
            placeholderTextColor={placeholderColor}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            textAlignVertical="center"
            underlineColorAndroid="transparent"
          />
        </View>
      </View>

      <View style={chatStyles.segmentContainer}>
        <TouchableOpacity
          style={chatStyles.segmentButton}
          onPress={() => setActiveFilter('all')}
          activeOpacity={0.85}
        >
          <ThemedText
            style={[
              chatStyles.segmentLabel,
              { color: activeFilter === 'all' ? ACCENT_COLOR : secondaryText },
            ]}
          >
            {FILTER_ALL_LABEL}
          </ThemedText>
          {activeFilter === 'all' ? <View style={[chatStyles.segmentUnderline, { backgroundColor: ACCENT_COLOR }]} /> : null}
        </TouchableOpacity>
        <TouchableOpacity
          style={chatStyles.segmentButton}
          onPress={() => setActiveFilter('unread')}
          activeOpacity={0.85}
        >
          <ThemedText
            style={[
              chatStyles.segmentLabel,
              { color: activeFilter === 'unread' ? ACCENT_COLOR : secondaryText },
            ]}
          >
            {`${FILTER_UNREAD_LABEL} (${unreadConversationCount})`}
          </ThemedText>
          {activeFilter === 'unread' ? <View style={[chatStyles.segmentUnderline, { backgroundColor: ACCENT_COLOR }]} /> : null}
        </TouchableOpacity>
        <TouchableOpacity
          style={chatStyles.segmentButton}
          onPress={() => {
            setShowFriendsList(false);
            setShowInvitationsList(!showInvitationsList);
          }}
          activeOpacity={0.85}
        >
          <ThemedText
            style={[
              chatStyles.segmentLabel,
              { color: showInvitationsList ? ACCENT_COLOR : secondaryText },
            ]}
          >
            {`好友申请 (${receivedInvitations.length})`}
          </ThemedText>
          {showInvitationsList ? <View style={[chatStyles.segmentUnderline, { backgroundColor: ACCENT_COLOR }]} /> : null}
        </TouchableOpacity>
        <TouchableOpacity
          style={chatStyles.segmentButton}
          onPress={() => {
            setShowInvitationsList(false);
            setShowFriendsList(!showFriendsList);
          }}
          activeOpacity={0.85}
        >
          <ThemedText
            style={[
              chatStyles.segmentLabel,
              { color: showFriendsList ? ACCENT_COLOR : secondaryText },
            ]}
          >
            {`好友 (${friends.length})`}
          </ThemedText>
          {showFriendsList ? <View style={[chatStyles.segmentUnderline, { backgroundColor: ACCENT_COLOR }]} /> : null}
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredConversations}
        keyExtractor={item => item.id}
        renderItem={renderConversation}
        contentContainerStyle={chatStyles.listContent}
        showsVerticalScrollIndicator={false}
        refreshing={refreshing}
        onRefresh={() => fetchConversations({ refreshing: true })}
        ListEmptyComponent={() => (
          <View style={chatStyles.emptyState}>
            {loading ? (
              <ActivityIndicator color={ACCENT_COLOR} />
            ) : error ? (
              <ThemedText style={[chatStyles.emptyStateText, { color: tertiaryText }]}>{EMPTY_ERROR_TEXT}</ThemedText>
            ) : query.trim() ? (
              <ThemedText style={[chatStyles.emptyStateText, { color: tertiaryText }]}>{EMPTY_NO_MATCH_TEXT}</ThemedText>
            ) : (
              <ThemedText style={[chatStyles.emptyStateText, { color: tertiaryText }]}>{EMPTY_MESSAGE_LABEL}</ThemedText>
            )}
          </View>
        )}
        ListFooterComponent={<View style={chatStyles.listFooter} />}
      />
    </View>
  );
};

const chatStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  searchWrapper: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    paddingHorizontal: 12,
    height: 38,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: '#111827',
    paddingVertical: 0,
  },
  segmentContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 2,
  },
  segmentButton: {
    marginRight: 20,
    alignItems: 'center',
  },
  segmentLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  segmentUnderline: {
    marginTop: 6,
    height: 3,
    borderRadius: 2,
    width: 18,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 24,
  },
  conversationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  avatarWrapper: {
    width: 48,
    height: 48,
    borderRadius: 24,
    overflow: 'hidden',
    marginRight: 12,
    backgroundColor: '#E5E7EB',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  conversationInfo: {
    flex: 1,
  },
  conversationMeta: {
    alignItems: 'flex-end',
    minWidth: 56,
  },
  conversationName: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  conversationMessage: {
    fontSize: 13,
  },
  conversationTime: {
    fontSize: 12,
    marginBottom: 6,
  },
  unreadBadge: {
    minWidth: 20,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  listFooter: {
    height: 12,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 64,
  },
  emptyStateText: {
    fontSize: 14,
    textAlign: 'center',
  },
});


