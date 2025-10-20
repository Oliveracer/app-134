import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { io, type Socket } from 'socket.io-client';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { randomUUID } from 'expo-crypto';

import { ThemedText } from '@/components/ThemedText';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useWallet } from '@/contexts/WalletContext';
import {
  DEFAULT_C2C_BASE_URL,
  c2cApi,
  type ChatConversation,
  type ChatConversationRoomType,
  type ChatConversationTradeType,
  type ChatMessage,
  type ChatMessageType,
  type ChatParticipantRole,
  type CreateDirectRoomResponse,
} from './_shared/api';

type ChatDetailParams = {
  id?: string;
  name?: string;
  roomType?: string;
  roomUuid?: string;
  tradeType?: string;
  tradeId?: string;
  participantType?: string;
  counterpartRole?: string;
  counterpartWallet?: string;
  avatarUrl?: string;
};

type ChatEntry = {
  id: string;
  sender: 'me' | 'peer' | 'system';
  content: string;
  messageType: ChatMessageType;
  fileUrl?: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt?: string;
  pending?: boolean;
  messageUuid?: string;
};

type MessageItem =
  | {
      id: string;
      kind: 'time';
      content: string;
    }
  | {
      id: string;
      kind: 'system';
      content: string;
    }
  | {
      id: string;
      kind: 'message';
      content: string;
      fromMe: boolean;
      messageType: ChatMessageType;
      fileUrl?: string | null;
      metadata?: Record<string, unknown> | null;
      pending?: boolean;
    };

const ACCENT_COLOR = '#22c55e';
const DEFAULT_AVATAR_URL = 'https://life-mainnet.com/images/user.png';
const LOADING_STATE_LABEL = '正在加载聊天记录…';
const EMPTY_STATE_LABEL = '暂无聊天记录';
const ERROR_STATE_LABEL = '加载聊天记录失败，请下拉重试';
const UNKNOWN_ERROR_LABEL = '未知错误';
const LOAD_OLDER_LABEL = '加载更早的消息';
const MESSAGE_PAGE_SIZE = 50;
const TIME_SEPARATOR_INTERVAL = 5 * 60 * 1000; // 5 分钟


const TRADE_CHAT_TYPES: ChatConversationTradeType[] = ['buy', 'sell'];

const isTradeChatType = (value: unknown): value is ChatConversationTradeType => {
  return typeof value === 'string' && TRADE_CHAT_TYPES.includes(value as ChatConversationTradeType);
};

const createMessageUuid = (): string => {
  return randomUUID();
};

const formatTimeLabel = (timeString?: string): string => {
  if (!timeString) return '';

  try {
    const date = new Date(timeString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return '刚刚';
    if (diffMins < 60) return `${diffMins}分钟前`;
    if (diffHours < 24) return `${diffHours}小时前`;
    if (diffDays < 7) return `${diffDays}天前`;

    return date.toLocaleDateString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (error) {
    console.error('Error formatting time:', error);
    return '';
  }
};
const mapMessageToEntry = (
  message: ChatMessage,
  participantRole: ChatParticipantRole,
): ChatEntry => {
  const senderType = message.sender_type;
  const sender: ChatEntry['sender'] =
    senderType === 'system' || message.message_type === 'system'
      ? 'system'
      : senderType === participantRole
      ? 'me'
      : 'peer';

  const rawMessageUuid = (message as { message_uuid?: unknown }).message_uuid;
  const messageUuid =
    typeof rawMessageUuid === 'string' && rawMessageUuid.trim().length > 0 ? rawMessageUuid : undefined;

  const id =
    typeof message.id === 'number' && !Number.isNaN(message.id)
      ? String(message.id)
      : messageUuid ?? `server-${message.created_at}`;

  return {
    id,
    sender,
    content: typeof message.content === 'string' ? message.content : '',
    messageType: message.message_type,
    fileUrl: message.file_url,
    metadata: message.metadata,
    createdAt: message.created_at,
    pending: false,
    messageUuid,
  };
};

const extractApiErrorMessage = (error: unknown, fallback = UNKNOWN_ERROR_LABEL) => {
  if (error && typeof error === 'object') {
    const payload = (error as Record<string, unknown>).payload as Record<string, unknown> | undefined;
    if (payload) {
      const payloadMessage = typeof payload.message === 'string' ? payload.message.trim() : undefined;
      if (payloadMessage) {
        return payloadMessage;
      }
      const nestedError = payload.error;
      if (typeof nestedError === 'string') {
        const trimmed = nestedError.trim();
        if (trimmed) {
          return trimmed;
        }
      } else if (nestedError && typeof nestedError === 'object') {
        const nestedMessage = typeof (nestedError as Record<string, unknown>).message === 'string'
          ? ((nestedError as Record<string, unknown>).message as string).trim()
          : undefined;
        if (nestedMessage) {
          return nestedMessage;
        }
      }
    }
  }
  if (error instanceof Error && error.message) {
    const match = error.message.match(/C2C API \d+:\s*(.*)$/);
    if (match?.[1]) {
      return match[1];
    }
    return error.message;
  }
  return fallback;
};
const buildChatEntriesFromServer = (
  source: ChatMessage[],
  participantRole: ChatParticipantRole,
): ChatEntry[] => {
  return source
    .map(message => mapMessageToEntry(message, participantRole))
    .sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return timeA - timeB;
    });
};

const mergeChatEntries = (existing: ChatEntry[], incoming: ChatEntry[]) => {
  const map = new Map<string, ChatEntry>();

  const add = (entry: ChatEntry) => {
    if (entry.messageUuid) {
      for (const [key, value] of map) {
        if (value.messageUuid && value.messageUuid === entry.messageUuid && key !== entry.id) {
          map.delete(key);
        }
      }
    }
    map.set(entry.id, entry);
  };

  existing.forEach(add);
  incoming.forEach(add);

  return Array.from(map.values()).sort((a, b) => {
    const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return timeA - timeB;
  });
};

export default function C2CChatDetailScreen() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const { currentAddress } = useWallet();
  const params = useLocalSearchParams<ChatDetailParams>();

  const participantName =
    typeof params.name === 'string' && params.name.length > 0 ? params.name : '联系人';

  const roomTypeParam = typeof params.roomType === 'string' ? params.roomType : undefined;
  const roomType: ChatConversationRoomType = roomTypeParam === 'direct' ? 'direct' : 'trade';

  const initialRoomUuid =
    typeof params.roomUuid === 'string' && params.roomUuid.trim().length > 0
      ? params.roomUuid.trim()
      : undefined;

  const numericRoomId =
    typeof params.id === 'string' && params.id.trim().length > 0
      ? Number.parseInt(params.id, 10)
      : Number.NaN;

  const initialRoomId = Number.isNaN(numericRoomId) ? null : numericRoomId;

  const tradeId =
    typeof params.tradeId === 'string' && params.tradeId.trim().length > 0
      ? params.tradeId.trim()
      : undefined;
  const tradeTypeValue = typeof params.tradeType === 'string' ? params.tradeType : undefined;
  const tradeType = isTradeChatType(tradeTypeValue) ? tradeTypeValue : undefined;

  const participantTypeParam = typeof params.participantType === 'string' ? params.participantType : undefined;
  const participantRole: ChatParticipantRole = participantTypeParam === 'leader' ? 'leader' : 'user';

  const counterpartRoleParam = typeof params.counterpartRole === 'string' ? params.counterpartRole : undefined;
  const isCertifiedMerchant = counterpartRoleParam === 'leader';
  const avatarUrlParam =
    typeof params.avatarUrl === 'string' && params.avatarUrl.trim().length > 0 ? params.avatarUrl.trim() : undefined;
  const avatarUri = avatarUrlParam || DEFAULT_AVATAR_URL;
  const targetWallet =
    typeof params.counterpartWallet === 'string' && params.counterpartWallet.trim().length > 0
      ? params.counterpartWallet.trim()
      : undefined;

  const [roomState, setRoomState] = useState<{ roomId: number | null; roomUuid?: string }>(
    () => ({ roomId: initialRoomId, roomUuid: initialRoomUuid }),
  );
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [composerError, setComposerError] = useState<string | null>(null);
  const [hasMoreBefore, setHasMoreBefore] = useState(true);

  const listRef = useRef<FlatList<MessageItem>>(null);
  const fetchAbortRef = useRef<AbortController | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const lastFetchTimeRef = useRef<number>(0);
  const fetchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const entriesRef = useRef<ChatEntry[]>(entries);

  // 保持entriesRef同步
  useEffect(() => {
    entriesRef.current = entries;
  }, [entries]);

  const isDark = colorScheme === 'dark';
  const backgroundColor = isDark ? '#0B1014' : '#FFFFFF';
  const surfaceColor = isDark ? '#111827' : '#FFFFFF';
  const dividerColor = isDark ? '#1E293B' : '#E5E7EB';
  const primaryText = isDark ? '#E2E8F0' : '#111827';
  const secondaryText = isDark ? '#94A3B8' : '#6B7280';
  const composerBackground = isDark ? '#111827' : '#FFFFFF';
  const textFieldBackground = isDark ? '#1F2937' : '#F5F5F5';
  const timeLabelColor = isDark ? '#64748B' : '#9CA3AF';

  const ensureDirectRoom = useCallback(async () => {
    if (roomType !== 'direct') {
      return roomState;
    }

    if (roomState.roomId || roomState.roomUuid) {
      return roomState;
    }
    if (!currentAddress || !targetWallet) {
      throw new Error('缺少直聊标识');
    }

    const response = await c2cApi.createOrGetDirectRoom({
      walletAddress: currentAddress,
      targetWallet,
    });

    const payload = (response as CreateDirectRoomResponse).data as ChatConversation | { room: ChatConversation } | undefined;
    const roomData = (payload as any)?.room ?? payload;

    if (!roomData) {
      throw new Error('未获取到直聊房间信息');
    }

    const nextState = {
      roomId: roomData.room_id ?? null,
      roomUuid: roomData.room_uuid ?? undefined,
    };
    setRoomState(nextState);
    return nextState;
  }, [currentAddress, roomState, roomType, targetWallet]);

  const messageItems = useMemo<MessageItem[]>(() => {
    const items: MessageItem[] = [];
    let lastTimestamp: number | null = null;

    entries.forEach(entry => {
      const createdAtMs = entry.createdAt ? new Date(entry.createdAt).getTime() : Number.NaN;
      if (!Number.isNaN(createdAtMs)) {
        if (lastTimestamp === null || createdAtMs - lastTimestamp >= TIME_SEPARATOR_INTERVAL) {
          items.push({
            id: `time-${entry.id}-${createdAtMs}`,
            kind: 'time',
            content: formatTimeLabel(entry.createdAt),
          });
        }
        lastTimestamp = createdAtMs;
      }

      if (entry.sender === 'system') {
        items.push({ id: `system-${entry.id}`, kind: 'system', content: entry.content });
      } else {
        items.push({
          id: entry.id,
          kind: 'message',
          content: entry.content,
          fromMe: entry.sender === 'me',
          messageType: entry.messageType,
          fileUrl: entry.fileUrl,
          metadata: entry.metadata ?? undefined,
          pending: entry.pending,
        });
      }
    });

    return items;
  }, [entries]);

  const markMessagesAsRead = useCallback(
    async (lastMessageId: number) => {
      if (!currentAddress) {
        return;
      }

      try {
        if (roomType === 'trade') {
          if (!tradeId || !tradeType) {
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
          let activeRoomId = roomState.roomId;
          let activeRoomUuid = roomState.roomUuid;
          if (!activeRoomId && !activeRoomUuid) {
            const ensured = await ensureDirectRoom();
            activeRoomId = ensured.roomId;
            activeRoomUuid = ensured.roomUuid;
          }
          if (!activeRoomId && !activeRoomUuid) {
            return;
          }

          await c2cApi.markChatConversationAsRead({
            roomType: 'direct',
            walletAddress: currentAddress,
            roomId: activeRoomId ?? undefined,
            roomUuid: activeRoomUuid,
            lastMessageId,
          });
        }
      } catch (err) {
        console.error('Failed to mark chat messages as read', err);
      }
    },
    [currentAddress, ensureDirectRoom, roomState, roomType, tradeId, tradeType],
  );

  const mergeServerMessages = useCallback(
    (serverMessages: ChatMessage[], mode: 'initial' | 'refresh' | 'older') => {
      const incomingEntries = buildChatEntriesFromServer(serverMessages, participantRole);
      setEntries(prev => {
        const base = mode === 'initial' ? prev.filter(entry => entry.pending) : prev;
        return mergeChatEntries(base, incomingEntries);
      });

      if (mode === 'older' || mode === 'initial') {
        setHasMoreBefore(serverMessages.length === MESSAGE_PAGE_SIZE);
      }
    },
    [participantRole],
  );

  const fetchMessages = useCallback(
    async (mode: 'initial' | 'refresh' | 'older' = 'initial') => {
      if (!currentAddress) {
        return;
      }

      // 防止429错误：限制请求频率（1秒内只能请求一次）
      const now = Date.now();
      const timeSinceLastFetch = now - lastFetchTimeRef.current;
      const MIN_FETCH_INTERVAL = 1000; // 1秒

      if (mode !== 'older' && timeSinceLastFetch < MIN_FETCH_INTERVAL) {
        console.log('请求过于频繁，跳过本次请求');
        return;
      }

      lastFetchTimeRef.current = now;

      if (mode === 'refresh') {
        setRefreshing(true);
      } else if (mode === 'older') {
        setLoadingOlder(true);
      } else {
        setLoading(true);
      }

      const controller = new AbortController();
      fetchAbortRef.current?.abort();
      fetchAbortRef.current = controller;

      try {
        let activeRoomId = roomState.roomId;
        let activeRoomUuid = roomState.roomUuid;

        if (roomType === 'direct') {
          const ensured = await ensureDirectRoom();
          activeRoomId = ensured.roomId;
          activeRoomUuid = ensured.roomUuid;
        }

        if (roomType === 'trade' && (!tradeId || !tradeType)) {
          throw new Error('缺少交易聊天参数');
        }
        if (roomType === 'direct' && !activeRoomId && !activeRoomUuid) {
          throw new Error('缺少直聊标识');
        }

        // 使用ref获取最新的entries，避免闭包陈旧值
        const firstMessage = entriesRef.current.find(entry => /^\d+$/.test(entry.id));
        const beforeId = mode === 'older' && firstMessage ? Number(firstMessage.id) : undefined;

        let response;
        if (roomType === 'trade') {
          response = await c2cApi.getTradeChatMessages({
            walletAddress: currentAddress,
            tradeId: tradeId!,
            tradeType: tradeType!,
            limit: MESSAGE_PAGE_SIZE,
            beforeId,
            signal: controller.signal,
          });
        } else {
          response = await c2cApi.getDirectChatMessages({
            walletAddress: currentAddress,
            roomId: activeRoomId ?? undefined,
            roomUuid: activeRoomUuid,
            limit: MESSAGE_PAGE_SIZE,
            beforeId,
            signal: controller.signal,
          });
        }

        const payload = response.data as { data?: ChatMessage[]; messages?: ChatMessage[] } | undefined;
        const serverMessages = Array.isArray(payload?.data)
          ? payload?.data ?? []
          : Array.isArray(payload?.messages)
          ? payload?.messages ?? []
          : [];

        mergeServerMessages(serverMessages, mode);

        const lastMessage = serverMessages[serverMessages.length - 1];
        if (lastMessage) {
          await markMessagesAsRead(lastMessage.id);
        }

        setError(null);
      } catch (err) {
        if (!controller.signal.aborted) {
          const message = extractApiErrorMessage(err, UNKNOWN_ERROR_LABEL);
          console.error('Failed to fetch chat messages', err);
          setError(message);
          if (mode !== 'older') {
            setComposerError(message);
          }
        }
      } finally {
        if (mode === 'refresh') {
          setRefreshing(false);
        } else if (mode === 'older') {
          setLoadingOlder(false);
        } else {
          setLoading(false);
        }
      }
    },
    // 优化依赖项：移除entries（使用ref获取最新值），减少重新创建
    [currentAddress, ensureDirectRoom, markMessagesAsRead, mergeServerMessages, roomState.roomId, roomState.roomUuid, roomType, tradeId, tradeType],
  );
  const handleRefresh = useCallback(() => {
    void fetchMessages('refresh');
  }, [fetchMessages]);

  useFocusEffect(
    useCallback(() => {
      // 清除之前的定时器
      if (fetchTimeoutRef.current) {
        clearTimeout(fetchTimeoutRef.current);
      }

      // 使用防抖延迟300ms，避免快速切换页面导致的重复请求
      fetchTimeoutRef.current = setTimeout(() => {
        void fetchMessages('initial');
      }, 300);

      return () => {
        if (fetchTimeoutRef.current) {
          clearTimeout(fetchTimeoutRef.current);
          fetchTimeoutRef.current = null;
        }
        fetchAbortRef.current?.abort();
      };
    }, [fetchMessages]),
  );

  useEffect(() => {
    return () => {
      fetchAbortRef.current?.abort();
    };
  }, []);

    const handleLoadOlder = useCallback(() => {
    if (!loadingOlder && hasMoreBefore) {
      void fetchMessages('older');
    }
  }, [fetchMessages, hasMoreBefore, loadingOlder]);

  const handleSend = useCallback(async () => {
    const trimmed = draft.trim();

    if (!trimmed || !currentAddress || sending) {
      return;
    }

    const messageUuid = createMessageUuid();
    const pendingEntry: ChatEntry = {
      id: `temp-${messageUuid}`,
      sender: 'me',
      content: trimmed,
      messageType: 'text',
      createdAt: new Date().toISOString(),
      pending: true,
      messageUuid,
    };

    setDraft('');
    setComposerError(null);
    setEntries(prev => mergeChatEntries(prev, [pendingEntry]));
    setSending(true);

    requestAnimationFrame(() => {
      listRef.current?.scrollToEnd({ animated: true });
    });

    try {
      if (roomType === 'trade') {
        if (!tradeId || !tradeType) {
          throw new Error('缺少交易聊天参数');
        }

        await c2cApi.sendTradeChatMessage({
          walletAddress: currentAddress,
          tradeId,
          tradeType,
          messageType: 'text',
          content: trimmed,
          messageUuid,
        });
      } else {
        let activeRoomId = roomState.roomId;
        let activeRoomUuid = roomState.roomUuid;
        if (!activeRoomId && !activeRoomUuid) {
          const ensured = await ensureDirectRoom();
          activeRoomId = ensured.roomId;
          activeRoomUuid = ensured.roomUuid;
        }
        if (!activeRoomId && !activeRoomUuid && !targetWallet) {
          throw new Error('缺少直聊标识');
        }

        await c2cApi.sendDirectChatMessage({
          walletAddress: currentAddress,
          roomId: activeRoomId ?? undefined,
          roomUuid: activeRoomUuid,
          targetWallet,
          messageType: 'text',
          content: trimmed,
          messageUuid,
        });
      }

      await fetchMessages('refresh');
    } catch (err) {
      const message = extractApiErrorMessage(err, UNKNOWN_ERROR_LABEL);
      console.error('Failed to send chat message', err);
      setEntries(prev =>
        prev.filter(entry => entry.messageUuid !== messageUuid && entry.id !== `temp-${messageUuid}`),
      );
      setComposerError(message);
    } finally {
      setSending(false);
    }
  }, [currentAddress, draft, ensureDirectRoom, fetchMessages, roomState, roomType, sending, targetWallet, tradeId, tradeType]);

  const handleIncomingMessage = useCallback(
    (message: ChatMessage) => {
      if (roomType === 'trade') {
        if (!tradeId || !tradeType) {
          return;
        }
        if (String(message.trade_id) !== String(tradeId) || message.trade_type !== tradeType) {
          return;
        }
      } else {
        const targetRoomId = roomState.roomId ?? initialRoomId;
        const targetRoomUuid = roomState.roomUuid ?? initialRoomUuid;
        if (targetRoomId && message.room_id !== targetRoomId) {
          return;
        }
        if (targetRoomUuid && message.room_uuid && message.room_uuid !== targetRoomUuid) {
          return;
        }
      }

      const entry = mapMessageToEntry(message, participantRole);
      setEntries(prev => mergeChatEntries(prev, [entry]));

      if (entry.sender === 'peer') {
        void markMessagesAsRead(Number(entry.id));
      }
    },
    [initialRoomId, initialRoomUuid, markMessagesAsRead, participantRole, roomState, roomType, tradeId, tradeType],
  );

  useEffect(() => {
    if (!currentAddress) {
      return;
    }

    let cancelled = false;
    let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;

    const connect = async () => {
      try {
        // 确保钱包地址小写（文档要求）
        let handshake: Record<string, string> = { walletAddress: currentAddress.toLowerCase() };

        if (roomType === 'trade') {
          if (!tradeId || !tradeType) {
            return;
          }
          handshake = {
            ...handshake,
            tradeId: String(tradeId),
            tradeType,
          };
        } else {
          const ensured = await ensureDirectRoom();
          if (!ensured.roomId && !ensured.roomUuid && !targetWallet) {
            return;
          }
          handshake = {
            ...handshake,
            roomType: 'direct',
          };
          if (ensured.roomId) {
            handshake.roomId = String(ensured.roomId);
          }
          if (ensured.roomUuid) {
            handshake.roomUuid = ensured.roomUuid;
          }
          if (!ensured.roomId && !ensured.roomUuid && targetWallet) {
            handshake.targetWallet = targetWallet;
          }
        }

        const socket = io(DEFAULT_C2C_BASE_URL, {
          path: '/socket.io',
          transports: ['polling', 'websocket'],  // 优先polling
          auth: handshake,
          reconnection: true,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 5000,
          reconnectionAttempts: 5,
          timeout: 20000,  // 连接超时20秒
          forceNew: false,  // 复用现有连接
          upgrade: true,   // 允许从polling升级到websocket
          // 修复xhr poll error的关键配置
          withCredentials: false,  // 禁用凭证，避免CORS问题
          extraHeaders: {
            'Accept': 'application/json',
          },
          // 添加重试策略
          randomizationFactor: 0.5,
          // 处理网络错误
          autoConnect: true,
          // 添加查询参数作为备选方案（兼容旧版后端）
          query: handshake,
        });

        socketRef.current = socket;

        // 连接成功事件
        socket.on('connect', () => {
          console.log('Socket 连接成功，ID:', socket.id);
          setComposerError(null);
        });

        // 连接错误事件
        socket.on('connect_error', (error) => {
          console.error('Socket 连接失败:', error.message, error);
          if (!cancelled) {
            // 更友好的错误提示
            let friendlyMessage = '连接失败，正在重试...';

            if (error.message.includes('websocket error')) {
              friendlyMessage = '实时通信连接中，请稍候...';
            } else if (error.message.includes('xhr poll error')) {
              friendlyMessage = '网络连接中，请稍候...';
              // xhr poll error通常是CORS或网络问题，等待自动重连
              console.warn('xhr poll error detected, will retry automatically');
            } else if (error.message.includes('timeout')) {
              friendlyMessage = '网络超时，正在重连...';
            } else if (error.message.includes('缺少') || error.message.includes('未授权')) {
              // 认证错误，不再重试
              friendlyMessage = error.message;
            }

            setComposerError(friendlyMessage);
          }
        });

        // 加入房间事件
        socket.on('chat:join', (data) => {
          console.log('成功加入聊天房间:', data);
        });

        // 接收实时消息
        socket.on('chat:message', (payload: ChatMessage) => {
          console.log('收到实时消息:', payload);
          if (!cancelled) {
            handleIncomingMessage(payload);
            // 自动滚动到底部
            requestAnimationFrame(() => {
              listRef.current?.scrollToEnd({ animated: true });
            });
          }
        });

        // 已读回执
        socket.on('chat:read', (readReceipt) => {
          console.log('收到已读回执:', readReceipt);
        });

        // 聊天错误
        socket.on('chat:error', payload => {
          if (!cancelled) {
            const message = (payload as { message?: string })?.message ?? '实时通道异常';
            console.warn('Chat socket error', payload);
            setComposerError(message);
          }
        });

        // 断开连接事件
        socket.on('disconnect', (reason) => {
          console.log('Socket 断开连接:', reason);
          if (reason === 'io server disconnect') {
            // 服务器主动断开，需要手动重连
            socket.connect();
          }
        });

        // 重连事件
        socket.on('reconnect', (attemptNumber) => {
          console.log('Socket 重连成功，尝试次数:', attemptNumber);
          setComposerError(null);
        });

        socket.on('reconnect_attempt', (attemptNumber) => {
          console.log('正在尝试重连，第', attemptNumber, '次');
        });

        socket.on('reconnect_failed', () => {
          console.error('Socket 重连失败');
          if (!cancelled) {
            setComposerError('网络连接失败，请检查网络');
          }
        });

        // 监听transport错误（重要：捕获xhr poll error的根源）
        socket.io.on('error', (error) => {
          console.error('Socket.IO transport error:', error);
        });

        socket.io.on('reconnect_error', (error) => {
          console.error('Socket.IO reconnect error:', error);
        });

        // 监听ping/pong保持连接
        socket.on('ping', () => {
          console.log('Socket ping');
        });

        socket.on('pong', (latency) => {
          console.log('Socket pong, latency:', latency, 'ms');
        });
      } catch (err) {
        console.error('Failed to establish chat socket', err);
      }
    };

    void connect();

    return () => {
      cancelled = true;
      if (reconnectTimeout) {
        clearTimeout(reconnectTimeout);
      }
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, [currentAddress, ensureDirectRoom, handleIncomingMessage, roomType, targetWallet, tradeId, tradeType]);

  const renderChatItem = useCallback(
    ({ item }: { item: MessageItem }) => {
      switch (item.kind) {
        case 'time':
          return (
            <View style={styles.timeSeparator}>
              <ThemedText style={[styles.timeSeparatorText, { color: timeLabelColor }]}>{item.content}</ThemedText>
            </View>
          );
        case 'system':
          return (
            <View style={styles.systemMessageWrapper}>
              <ThemedText style={[styles.systemMessageText, { color: secondaryText }]}>{item.content}</ThemedText>
            </View>
          );
        case 'message':
        default: {
          const renderContent = () => {
            if (item.messageType === 'image' && item.fileUrl) {
              return <Image source={{ uri: item.fileUrl }} style={styles.messageImage} contentFit="cover" />;
            }
            if (item.messageType === 'file' && item.fileUrl) {
              return (
                <TouchableOpacity
                  onPress={() => {
                    Linking.openURL(item.fileUrl!).catch(() => {
                      console.error('Failed to open chat attachment', item.fileUrl);
                      setComposerError('无法打开文件链接');
                    });
                  }}
                >
                  <ThemedText style={[styles.fileMessageText, { color: item.fromMe ? '#FFFFFF' : primaryText }]}>查看文件</ThemedText>
                </TouchableOpacity>
              );
            }
            return (
              <ThemedText style={[styles.messageText, { color: item.fromMe ? '#FFFFFF' : primaryText }]}>
                {item.content}
              </ThemedText>
            );
          };

          return (
            <View
              style={[
                styles.messageBubble,
                {
                  alignSelf: item.fromMe ? 'flex-end' : 'flex-start',
                  backgroundColor: item.fromMe ? ACCENT_COLOR : surfaceColor,
                  borderTopLeftRadius: item.fromMe ? 16 : 4,
                  borderTopRightRadius: item.fromMe ? 4 : 16,
                  opacity: item.pending ? 0.6 : 1,
                },
              ]}
            >
              {renderContent()}
              {item.pending ? (
                <ThemedText style={styles.pendingText}>发送中…</ThemedText>
              ) : null}
            </View>
          );
        }
      }
    },
    [primaryText, secondaryText, setComposerError, surfaceColor, timeLabelColor],
  );

  const listHeader = useMemo(() => {
    if (!hasMoreBefore) {
      return <View style={{ height: 12 }} />;
    }
    return (
      <TouchableOpacity style={styles.loadMoreButton} onPress={handleLoadOlder} disabled={loadingOlder}>
        {loadingOlder ? (
          <ActivityIndicator size="small" color={timeLabelColor} />
        ) : (
          <ThemedText style={[styles.loadMoreText, { color: timeLabelColor }]}>{LOAD_OLDER_LABEL}</ThemedText>
        )}
      </TouchableOpacity>
    );
  }, [handleLoadOlder, hasMoreBefore, loadingOlder, timeLabelColor]);

  const emptyComponent = useMemo(() => {
    if (loading) {
      return (
        <View style={styles.emptyState}>
          <ActivityIndicator color={ACCENT_COLOR} />
          <ThemedText style={[styles.emptyStateText, { color: secondaryText, marginTop: 12 }]}>
            {LOADING_STATE_LABEL}
          </ThemedText>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.emptyState}>
          <ThemedText style={[styles.emptyStateText, { color: secondaryText }]}>{ERROR_STATE_LABEL}</ThemedText>
        </View>
      );
    }

    return (
      <View style={styles.emptyState}>
        <ThemedText style={[styles.emptyStateText, { color: secondaryText }]}>{EMPTY_STATE_LABEL}</ThemedText>
      </View>
    );
  }, [error, loading, secondaryText]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor }]}> 
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <View style={[styles.container, { backgroundColor }]}> 
        <View style={[styles.header, { borderBottomColor: dividerColor }]}> 
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()} activeOpacity={0.75}>
            <Ionicons name="chevron-back" size={20} color={primaryText} />
          </TouchableOpacity>
          <View style={styles.headerAvatarWrapper}>
            <Image source={{ uri: avatarUri }} style={styles.headerAvatar} contentFit="cover" />
          </View>
          <View style={styles.headerInfo}>
            <ThemedText style={[styles.headerTitle, { color: primaryText }]} numberOfLines={1}>
              {participantName}
            </ThemedText>
            {isCertifiedMerchant ? (
              <ThemedText style={[styles.headerSubtitle, { color: secondaryText }]} numberOfLines={1}>
                认证商家
              </ThemedText>
            ) : null}
          </View>
        </View>

        <KeyboardAvoidingView
          style={styles.contentWrapper}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}
        >
          <FlatList
            ref={listRef}
            data={messageItems}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.messageList}
            renderItem={renderChatItem}
            ListHeaderComponent={listHeader}
            ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            refreshing={refreshing}
            onRefresh={handleRefresh}
            ListEmptyComponent={emptyComponent}
          />

          <View style={[styles.composerContainer, { borderTopColor: dividerColor, backgroundColor: composerBackground }]}>
            <TouchableOpacity style={[styles.iconButton, { backgroundColor: textFieldBackground }]} activeOpacity={0.8}>
              <Ionicons name="mic-outline" size={22} color={primaryText} />
            </TouchableOpacity>
            <View style={[styles.textFieldWrapper, { backgroundColor: textFieldBackground, borderColor: dividerColor }]}> 
              <TextInput
                style={[styles.textInput, { color: primaryText }]}
                placeholder="在此输入信息"
                placeholderTextColor={secondaryText}
                value={draft}
                onChangeText={value => {
                  setDraft(value);
                  if (composerError) {
                    setComposerError(null);
                  }
                }}
                multiline
                maxLength={500}
                underlineColorAndroid="transparent"
                returnKeyType="send"
                onSubmitEditing={handleSend}
                blurOnSubmit={false}
                editable={!sending}
              />
              {composerError ? (
                <ThemedText style={styles.composerErrorText}>{composerError}</ThemedText>
              ) : null}
            </View>
            <TouchableOpacity
              style={[
                styles.iconButton,
                {
                  backgroundColor: textFieldBackground,
                  opacity: draft.trim().length > 0 && !sending ? 1 : 0.4,
                },
              ]}
              onPress={handleSend}
              activeOpacity={0.8}
              disabled={draft.trim().length === 0 || sending}
            >
              <Ionicons name="send" size={24} color={draft.trim().length > 0 && !sending ? primaryText : secondaryText} />
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  backButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerAvatarWrapper: {
    width: 40,
    height: 40,
    borderRadius: 8,
    overflow: 'hidden',
  },
  headerAvatar: {
    width: '100%',
    height: '100%',
  },
  headerInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  headerSubtitle: {
    marginTop: 4,
    fontSize: 12,
  },
  contentWrapper: {
    flex: 1,
  },
  messageList: {
    flexGrow: 1,
    padding: 16,
  },
  messageBubble: {
    maxWidth: '80%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 22,
  },
  pendingText: {
    marginTop: 6,
    fontSize: 11,
    color: 'rgba(255,255,255,0.75)',
  },
  messageImage: {
    width: 180,
    height: 180,
    borderRadius: 12,
  },
  fileMessageText: {
    fontSize: 15,
    lineHeight: 22,
    textDecorationLine: 'underline',
  },
  timeSeparator: {
    alignItems: 'center',
    marginBottom: 8,
  },
  timeSeparatorText: {
    fontSize: 12,
    lineHeight: 16,
  },
  systemMessageWrapper: {
    alignItems: 'center',
  },
  systemMessageText: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  loadMoreButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  loadMoreText: {
    fontSize: 12,
    lineHeight: 16,
  },
  composerErrorText: {
    marginTop: 6,
    fontSize: 12,
    color: '#EF4444',
  },
  composerContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    gap: 12,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textFieldWrapper: {
    flex: 1,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    lineHeight: 20,
    maxHeight: 120,
    padding: 0,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyStateText: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
});




