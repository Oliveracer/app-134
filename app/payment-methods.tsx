import React, { useCallback, useMemo, useState } from 'react';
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
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import {
  ApiError,
  createPaymentMethod,
  deletePaymentMethod,
  extractNickname,
  fetchPaymentMethods,
  fetchUserProfile,
  type CreatePaymentMethodPayload,
  type PaymentMethodRecord,
  type PaymentMethodType,
  type UpdatePaymentMethodPayload,
  type UserProfile,
  uploadPaymentMethodQrCode,
} from '@/utils/ctoc';
import { useWallet } from '@/contexts/WalletContext';
import { ToastManager } from '@/utils/toast';
import { scaleFontSize, scaleSpacing, scaleWidth, scaleHeight } from '@/utils/responsiveLayout';

const TYPE_META: Record<PaymentMethodType, { label: string; accentColor: string }> = {
  bank_card: { label: '银行借记卡', accentColor: '#F59E0B' },
  wechat: { label: '微信', accentColor: '#34A853' },
  alipay: { label: '支付宝', accentColor: '#2563EB' },
};

const DEFAULT_ACCENT_COLOR = '#94A3B8';

const FALLBACK_PHONE_NUMBER = '18237686747';

const MAX_IBAN_LENGTH = 34;

type ModalMode = 'create' | 'edit';

type PaymentFormState = {
  method_type: PaymentMethodType;
  method_name: string;
  account_name: string;
  account_number: string;
  bank_name: string;
  branch_name: string;
  iban: string;
  qr_code_url?: string | null;
};

const getDefaultFormState = (methodType: PaymentMethodType): PaymentFormState => ({
  method_type: methodType,
  method_name: '',
  account_name: '',
  account_number: '',
  bank_name: '',
  branch_name: '',
  iban: '',
  qr_code_url: undefined,
});

const getErrorMessage = (error: unknown, fallback: string) => {
  if (error instanceof ApiError) {
    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
};

const PaymentMethods = () => {
  const { currentAddress } = useWallet();
  const [userProfile, setUserProfile] = useState<UserProfileState>({ state: 'idle' });
  const [methods, setMethods] = useState<PaymentMethodRecord[]>([]);
  const [isLoadingMethods, setIsLoadingMethods] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState<ModalMode>('create');
  const [activeMethod, setActiveMethod] = useState<PaymentMethodRecord | null>(null);
  const [formState, setFormState] = useState<PaymentFormState>(getDefaultFormState('bank_card'));
  const [qrPreviewUri, setQrPreviewUri] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingQr, setIsUploadingQr] = useState(false);
  const [deletingMethodType, setDeletingMethodType] = useState<PaymentMethodType | null>(null);

  const walletMissing = !currentAddress;

  const loadUserProfile = useCallback(async () => {
    if (!currentAddress) {
      setUserProfile({ state: 'idle' });
      return;
    }

    setUserProfile({ state: 'loading' });

    try {
      const profile = await fetchUserProfile(currentAddress);
      setUserProfile({ state: 'success', profile });
    } catch (error) {
      console.warn('Failed to load user profile', error);
      setUserProfile({ state: 'error' });
    }
  }, [currentAddress]);

  const loadPaymentMethods = useCallback(
    async (mode: 'initial' | 'refresh' = 'initial') => {
      if (!currentAddress) {
        setMethods([]);
        return;
      }

      if (mode === 'initial') {
        setIsLoadingMethods(true);
      } else {
        setIsRefreshing(true);
      }

      try {
        const data = await fetchPaymentMethods(currentAddress);
        setMethods(data);
      } catch (error) {
        ToastManager.error({
          title: '加载收款方式失败',
          message: getErrorMessage(error, '请稍后重试'),
        });
      } finally {
        if (mode === 'initial') {
          setIsLoadingMethods(false);
        } else {
          setIsRefreshing(false);
        }
      }
    },
    [currentAddress]
  );

  useFocusEffect(
    useCallback(() => {
      loadUserProfile();
      loadPaymentMethods();
    }, [loadPaymentMethods, loadUserProfile])
  );

  const displayName = useMemo(() => {
    if (userProfile.state === 'loading') {
      return '加载中...';
    }

    if (userProfile.state === 'success') {
      return extractNickname(userProfile.profile);
    }

    return extractNickname(null);
  }, [userProfile]);

  const contactNumber = userProfile.state === 'loading' ? '加载中...' : FALLBACK_PHONE_NUMBER;

  const handleGoBack = () => {
    router.back();
  };

  const openCreateModal = () => {
    if (walletMissing) {
      ToastManager.info({ title: '请先连接钱包' });
      return;
    }

    // 跳转到推荐收款方式页面
    router.push('/recommended-payment-methods');
  };

  const openEditModal = (method: PaymentMethodRecord) => {
    setModalMode('edit');
    setActiveMethod(method);
    setFormState({
      method_type: method.method_type,
      method_name: method.method_name,
      account_name: method.account_name,
      account_number: method.account_number,
      bank_name: method.bank_name ?? '',
      branch_name: method.branch_name ?? '',
      iban: method.iban ?? '',
      qr_code_url: method.qr_code_url ?? undefined,
    });
    setQrPreviewUri(method.qr_code_url ?? null);
    setModalVisible(true);
  };

  const closeModal = () => {
    if (isSubmitting) {
      return;
    }

    setModalVisible(false);
    setActiveMethod(null);
    setQrPreviewUri(null);
    setFormState(getDefaultFormState('bank_card'));
  };

  const isBankType = formState.method_type === 'bank_card';

  const updateFormField = <K extends keyof PaymentFormState>(key: K, value: PaymentFormState[K]) => {
    setFormState((prev) => ({ ...prev, [key]: value }));
  };

  const handleSelectType = (type: PaymentMethodType) => {
    updateFormField('method_type', type);

    if (type !== 'bank_card') {
      setFormState((prev) => ({
        ...prev,
        bank_name: '',
        branch_name: '',
        iban: '',
      }));
    }
  };

  const handlePickQrCode = async () => {
    if (walletMissing) {
      ToastManager.info({ title: '请先连接钱包' });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.9,
      allowsMultipleSelection: false,
    });

    if (result.canceled) {
      return;
    }

    const asset = result.assets?.[0];

    if (!asset?.uri) {
      ToastManager.error({ title: '选择二维码失败', message: '无法读取所选图片' });
      return;
    }

    const formData = new FormData();

    const fileName = asset.fileName || `qr_code_${Date.now()}.jpg`;
    const mimeType = asset.type || asset.mimeType || 'image/jpeg';

    formData.append('qr_code', {
      uri: asset.uri,
      name: fileName,
      type: mimeType,
    } as any);

    setIsUploadingQr(true);

    try {
      const uploadResult = await uploadPaymentMethodQrCode(currentAddress as string, formData);
      updateFormField('qr_code_url', uploadResult.url);
      setQrPreviewUri(uploadResult.url);
      ToastManager.success({ title: '二维码上传成功' });
    } catch (error) {
      ToastManager.error({
        title: '二维码上传失败',
        message: getErrorMessage(error, '请检查网络后重试'),
      });
    } finally {
      setIsUploadingQr(false);
    }
  };

  const handleRemoveQrCode = () => {
    updateFormField('qr_code_url', null);
    setQrPreviewUri(null);
  };

  const buildCreatePayload = (): CreatePaymentMethodPayload | null => {
    const methodName = formState.method_name.trim();
    const accountName = formState.account_name.trim();
    const accountNumber = formState.account_number.trim();
    const bankName = formState.bank_name.trim();
    const branchName = formState.branch_name.trim();
    const iban = formState.iban.trim();

    if (!methodName) {
      ToastManager.error({ title: '请输入展示名称' });
      return null;
    }

    if (!accountName) {
      ToastManager.error({ title: '请输入收款姓名' });
      return null;
    }

    if (!accountNumber) {
      ToastManager.error({ title: '请输入账号信息' });
      return null;
    }

    if (formState.method_type === 'bank_card' && !bankName) {
      ToastManager.error({ title: '请输入开户银行名称' });
      return null;
    }

    if (iban && iban.length > MAX_IBAN_LENGTH) {
      ToastManager.error({ title: `IBAN 长度不能超过 ${MAX_IBAN_LENGTH}` });
      return null;
    }

    const payload: CreatePaymentMethodPayload = {
      method_type: formState.method_type,
      method_name: methodName,
      account_name: accountName,
      account_number: accountNumber,
      bank_name: formState.method_type === 'bank_card' ? bankName : undefined,
      branch_name: formState.method_type === 'bank_card' && branchName ? branchName : undefined,
      iban: formState.method_type === 'bank_card' && iban ? iban : undefined,
      qr_code_url: formState.qr_code_url === undefined ? undefined : formState.qr_code_url,
    };

    return payload;
  };

  const buildUpdatePayload = (): UpdatePaymentMethodPayload | null => {
    const methodName = formState.method_name.trim();
    const accountName = formState.account_name.trim();
    const accountNumber = formState.account_number.trim();
    const bankName = formState.bank_name.trim();
    const branchName = formState.branch_name.trim();
    const iban = formState.iban.trim();

    if (!methodName) {
      ToastManager.error({ title: '请输入展示名称' });
      return null;
    }

    if (!accountName) {
      ToastManager.error({ title: '请输入收款姓名' });
      return null;
    }

    if (!accountNumber) {
      ToastManager.error({ title: '请输入账号信息' });
      return null;
    }

    if (formState.method_type === 'bank_card' && !bankName) {
      ToastManager.error({ title: '请输入开户银行名称' });
      return null;
    }

    if (iban && iban.length > MAX_IBAN_LENGTH) {
      ToastManager.error({ title: `IBAN 长度不能超过 ${MAX_IBAN_LENGTH}` });
      return null;
    }

    const payload: UpdatePaymentMethodPayload = {
      method_name: methodName,
      account_name: accountName,
      account_number: accountNumber,
      bank_name: formState.method_type === 'bank_card' ? bankName : undefined,
      branch_name: formState.method_type === 'bank_card' && branchName ? branchName : undefined,
      iban: formState.method_type === 'bank_card' && iban ? iban : undefined,
    };

    if (formState.qr_code_url === null) {
      payload.qr_code_url = null;
    } else if (typeof formState.qr_code_url === 'string') {
      payload.qr_code_url = formState.qr_code_url;
    }

    return payload;
  };

  const handleSubmit = async () => {
    if (walletMissing) {
      ToastManager.info({ title: '请先连接钱包' });
      return;
    }

    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);

    try {
      if (modalMode === 'create') {
        const payload = buildCreatePayload();

        if (!payload) {
          setIsSubmitting(false);
          return;
        }

        await createPaymentMethod(currentAddress, payload);
        ToastManager.success({ title: '收款方式已添加' });
      } else if (modalMode === 'edit' && activeMethod) {
        const payload = buildUpdatePayload();

        if (!payload) {
          setIsSubmitting(false);
          return;
        }

        await updatePaymentMethod(currentAddress, activeMethod.method_type, payload);
        ToastManager.success({ title: '收款方式已更新' });
      }

      await loadPaymentMethods();
      closeModal();
    } catch (error) {
      ToastManager.error({
        title: '操作失败',
        message: getErrorMessage(error, '请稍后再试'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDeleteMethod = (method: PaymentMethodRecord) => {
    if (deletingMethodType) {
      return;
    }

    Alert.alert(
      '删除收款方式',
      `确认删除 ${TYPE_META[method.method_type]?.label ?? method.method_type} 吗？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: () => handleDeleteMethod(method),
        },
      ]
    );
  };

  const handleDeleteMethod = async (method: PaymentMethodRecord) => {
    setDeletingMethodType(method.method_type);

    try {
      await deletePaymentMethod(currentAddress as string, method.method_type);
      ToastManager.success({ title: '收款方式已删除' });
      await loadPaymentMethods();
    } catch (error) {
      ToastManager.error({
        title: '删除失败',
        message: getErrorMessage(error, '请稍后重试'),
      });
    } finally {
      setDeletingMethodType(null);
    }
  };

  const renderPaymentCard = (method: PaymentMethodRecord) => {
    const meta = TYPE_META[method.method_type] ?? { label: method.method_type, accentColor: DEFAULT_ACCENT_COLOR };

    return (
      <View key={method.id} style={styles.paymentCard}>
        <View style={styles.cardHeader}>
          <View style={[styles.cardAccent, { backgroundColor: meta.accentColor }]} />
          <Text style={styles.cardTitle}>{meta.label}</Text>
          <TouchableOpacity style={styles.editButton} onPress={() => openEditModal(method)}>
            <Ionicons name="create-outline" size={18} color="#666666" />
          </TouchableOpacity>
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.cardName}>{method.account_name}</Text>
          <Text style={styles.cardDetail}>{method.account_number}</Text>
          {method.qr_code_url ? (
            <Text style={styles.cardQRLabel}>二维码</Text>
          ) : null}
        </View>
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="card-outline" size={48} color="#9CA3AF" />
      <Text style={styles.emptyTitle}>暂无收款方式</Text>
      <Text style={styles.emptySubtitle}>点击下方按钮，添加您的第一条收款方式</Text>
    </View>
  );

  return (
    <View style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      <View style={styles.header}>
        <TouchableOpacity onPress={handleGoBack} style={styles.headerButton}>
          <Ionicons name="chevron-back" size={22} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>C2C收款方式</Text>
        <View style={styles.headerSpacer} />
      </View>
      <ScrollView
        contentContainerStyle={styles.contentContainer}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => loadPaymentMethods('refresh')} tintColor="#0A130F" />}
        showsVerticalScrollIndicator={false}
      >
        {walletMissing ? (
          <View style={styles.noticeBox}>
            <Text style={styles.noticeText}>请连接钱包后管理收款方式。</Text>
          </View>
        ) : null}
        {isLoadingMethods ? (
          <View style={styles.loaderWrapper}>
            <ActivityIndicator size="large" color="#0A130F" />
          </View>
        ) : methods.length === 0 ? (
          renderEmptyState()
        ) : (
          <View style={styles.cardsSection}>{methods.map(renderPaymentCard)}</View>
        )}
      </ScrollView>
      <View style={styles.bottomButtonContainer}>
        <TouchableOpacity style={[styles.addButton, walletMissing && styles.addButtonDisabled]} onPress={openCreateModal} disabled={walletMissing}>
          <Text style={styles.addButtonText}>添加收款方式</Text>
        </TouchableOpacity>
      </View>
      <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={closeModal}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{modalMode === 'create' ? '新增收款方式' : '编辑收款方式'}</Text>
              <TouchableOpacity onPress={closeModal} disabled={isSubmitting}>
                <Ionicons name="close" size={22} color="#111827" />
              </TouchableOpacity>
            </View>
            {modalMode === 'create' ? (
              <View style={styles.typeSelector}>
                {(Object.keys(TYPE_META) as PaymentMethodType[]).map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[styles.typePill, formState.method_type === type && styles.typePillActive]}
                    onPress={() => handleSelectType(type)}
                  >
                    <Text style={[styles.typePillText, formState.method_type === type && styles.typePillTextActive]}>
                      {TYPE_META[type].label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <View style={styles.typeReadonly}>
                <Text style={styles.typeReadonlyLabel}>收款类型</Text>
                <Text style={styles.typeReadonlyValue}>{TYPE_META[formState.method_type]?.label ?? formState.method_type}</Text>
              </View>
            )}
            <View style={styles.formGroup}>
              <Text style={styles.inputLabel}>展示名称</Text>
              <TextInput
                style={styles.input}
                placeholder="例如 招商储蓄卡"
                value={formState.method_name}
                onChangeText={(value) => updateFormField('method_name', value)}
                placeholderTextColor="#9CA3AF"
              />
            </View>
            <View style={styles.formGroup}>
              <Text style={styles.inputLabel}>收款姓名</Text>
              <TextInput
                style={styles.input}
                placeholder="请输入真实姓名"
                value={formState.account_name}
                onChangeText={(value) => updateFormField('account_name', value)}
                placeholderTextColor="#9CA3AF"
              />
            </View>
            <View style={styles.formGroup}>
              <Text style={styles.inputLabel}>账号</Text>
              <TextInput
                style={styles.input}
                placeholder="银行卡号 / 支付宝 / 微信账号"
                value={formState.account_number}
                onChangeText={(value) => updateFormField('account_number', value)}
                placeholderTextColor="#9CA3AF"
                keyboardType="default"
                autoCapitalize="none"
              />
            </View>
            {isBankType ? (
              <View>
                <View style={styles.formGroup}>
                  <Text style={styles.inputLabel}>开户银行</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="例如 招商银行"
                    value={formState.bank_name}
                    onChangeText={(value) => updateFormField('bank_name', value)}
                    placeholderTextColor="#9CA3AF"
                  />
                </View>
                <View style={styles.formGroup}>
                  <Text style={styles.inputLabel}>支行（选填）</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="可填写开户支行"
                    value={formState.branch_name}
                    onChangeText={(value) => updateFormField('branch_name', value)}
                    placeholderTextColor="#9CA3AF"
                  />
                </View>
                <View style={styles.formGroup}>
                  <Text style={styles.inputLabel}>IBAN（选填）</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="最多 34 位"
                    value={formState.iban}
                    onChangeText={(value) => updateFormField('iban', value)}
                    placeholderTextColor="#9CA3AF"
                    autoCapitalize="characters"
                  />
                </View>
              </View>
            ) : null}
            <View style={styles.qrSection}>
              <Text style={styles.inputLabel}>收款二维码（选填）</Text>
              {qrPreviewUri ? (
                <View style={styles.qrPreviewWrapper}>
                  <Image source={{ uri: qrPreviewUri }} style={styles.qrPreviewLarge} resizeMode="cover" />
                  <TouchableOpacity style={styles.qrRemoveButton} onPress={handleRemoveQrCode} disabled={isUploadingQr}>
                    <Ionicons name="trash-outline" size={16} color="#DC2626" />
                    <Text style={styles.qrRemoveText}>移除</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
              <TouchableOpacity style={styles.qrUploadButton} onPress={handlePickQrCode} disabled={isUploadingQr}>
                {isUploadingQr ? <ActivityIndicator size="small" color="#0A130F" /> : <Ionicons name="image-outline" size={18} color="#0A130F" />}
                <Text style={styles.qrUploadText}>{qrPreviewUri ? '重新上传' : '上传二维码'}</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.secondaryButton} onPress={closeModal} disabled={isSubmitting}>
                <Text style={styles.secondaryButtonText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.primaryButton, isSubmitting && styles.primaryButtonDisabled]} onPress={handleSubmit} disabled={isSubmitting}>
                {isSubmitting ? <ActivityIndicator size="small" color="#ffffff" /> : <Text style={styles.primaryButtonText}>保存</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

type UserProfileState =
  | { state: 'idle' }
  | { state: 'loading' }
  | { state: 'error' }
  | { state: 'success'; profile: UserProfile };

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: scaleSpacing(16),
    paddingVertical: scaleSpacing(12),
    backgroundColor: '#FFFFFF',
  },
  headerButton: {
    width: scaleWidth(32),
    height: scaleHeight(32),
    borderRadius: scaleSpacing(16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: scaleFontSize(17),
    fontWeight: '600',
    color: '#111827',
  },
  headerSpacer: {
    width: scaleWidth(32),
    height: scaleHeight(32),
  },
  contentContainer: {
    flexGrow: 1,
    paddingHorizontal: scaleSpacing(16),
    paddingTop: scaleSpacing(16),
    paddingBottom: scaleSpacing(100),
  },
  noticeBox: {
    padding: scaleSpacing(12),
    borderRadius: scaleSpacing(12),
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F59E0B',
    marginBottom: scaleSpacing(16),
  },
  noticeText: {
    color: '#92400E',
    fontSize: scaleFontSize(13),
  },
  loaderWrapper: {
    paddingVertical: scaleSpacing(64),
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardsSection: {
    marginBottom: scaleSpacing(16),
  },
  paymentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: scaleSpacing(12),
    padding: scaleSpacing(16),
    marginBottom: scaleSpacing(12),
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: scaleSpacing(12),
  },
  cardAccent: {
    width: scaleWidth(6),
    height: scaleHeight(6),
    borderRadius: scaleSpacing(3),
    marginRight: scaleSpacing(8),
  },
  cardTitle: {
    fontSize: scaleFontSize(14),
    fontWeight: '600',
    color: '#0A130F',
    flex: 1,
  },
  editButton: {
    padding: scaleSpacing(4),
  },
  cardBody: {
    paddingLeft: scaleSpacing(14),
  },
  cardName: {
    fontSize: scaleFontSize(13),
    color: '#666666',
    marginBottom: scaleSpacing(4),
  },
  cardDetail: {
    fontSize: scaleFontSize(14),
    fontWeight: '500',
    color: '#0A130F',
    marginBottom: scaleSpacing(4),
  },
  cardQRLabel: {
    fontSize: scaleFontSize(13),
    color: '#666666',
    marginTop: scaleSpacing(4),
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: scaleSpacing(80),
  },
  emptyTitle: {
    marginTop: scaleSpacing(16),
    fontSize: scaleFontSize(16),
    fontWeight: '600',
    color: '#111827',
  },
  emptySubtitle: {
    marginTop: scaleSpacing(8),
    fontSize: scaleFontSize(13),
    color: '#6B7280',
    textAlign: 'center',
  },
  bottomButtonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#F5F5F5',
    paddingHorizontal: scaleSpacing(16),
    paddingTop: scaleSpacing(12),
    paddingBottom: scaleSpacing(32),
  },
  addButton: {
    backgroundColor: '#0A130F',
    borderRadius: scaleSpacing(30),
    paddingVertical: scaleSpacing(16),
    alignItems: 'center',
  },
  addButtonDisabled: {
    opacity: 0.5,
  },
  addButtonText: {
    fontSize: scaleFontSize(16),
    fontWeight: '600',
    color: '#ffffff',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: scaleSpacing(24),
  },
  modalContainer: {
    width: '100%',
    borderRadius: scaleSpacing(20),
    backgroundColor: '#ffffff',
    padding: scaleSpacing(20),
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: scaleSpacing(12),
  },
  modalTitle: {
    fontSize: scaleFontSize(17),
    fontWeight: '600',
    color: '#111827',
  },
  typeSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: scaleSpacing(12),
  },
  typePill: {
    flex: 1,
    borderRadius: scaleSpacing(999),
    paddingVertical: scaleSpacing(8),
    marginHorizontal: scaleSpacing(4),
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  typePillActive: {
    backgroundColor: '#0A130F',
  },
  typePillText: {
    color: '#374151',
    fontSize: scaleFontSize(13),
    fontWeight: '500',
  },
  typePillTextActive: {
    color: '#ffffff',
  },
  typeReadonly: {
    marginBottom: scaleSpacing(12),
  },
  typeReadonlyLabel: {
    fontSize: scaleFontSize(12),
    color: '#6B7280',
    marginBottom: scaleSpacing(4),
  },
  typeReadonlyValue: {
    fontSize: scaleFontSize(15),
    fontWeight: '500',
    color: '#111827',
  },
  formGroup: {
    marginBottom: scaleSpacing(12),
  },
  inputLabel: {
    fontSize: scaleFontSize(12),
    color: '#6B7280',
    marginBottom: scaleSpacing(6),
  },
  input: {
    borderRadius: scaleSpacing(12),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: scaleSpacing(12),
    paddingVertical: scaleSpacing(10),
    fontSize: scaleFontSize(14),
    color: '#111827',
  },
  qrSection: {
    marginTop: scaleSpacing(4),
  },
  qrPreviewWrapper: {
    marginBottom: scaleSpacing(12),
    position: 'relative',
    alignSelf: 'flex-start',
  },
  qrPreviewLarge: {
    width: scaleWidth(120),
    height: scaleHeight(120),
    borderRadius: scaleSpacing(16),
  },
  qrRemoveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'absolute',
    bottom: scaleSpacing(8),
    right: scaleSpacing(-4),
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: scaleSpacing(8),
    paddingVertical: scaleSpacing(4),
    borderRadius: scaleSpacing(999),
  },
  qrRemoveText: {
    marginLeft: scaleSpacing(4),
    fontSize: scaleFontSize(12),
    color: '#DC2626',
  },
  qrUploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: scaleSpacing(12),
    borderWidth: 1,
    borderColor: '#0A130F',
    paddingVertical: scaleSpacing(10),
  },
  qrUploadText: {
    marginLeft: scaleSpacing(6),
    fontSize: scaleFontSize(14),
    fontWeight: '500',
    color: '#0A130F',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: scaleSpacing(24),
  },
  secondaryButton: {
    flex: 1,
    borderRadius: scaleSpacing(16),
    borderWidth: 1,
    borderColor: '#D1D5DB',
    paddingVertical: scaleSpacing(12),
    marginRight: scaleSpacing(8),
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: scaleFontSize(14),
    fontWeight: '500',
    color: '#111827',
  },
  primaryButton: {
    flex: 1,
    borderRadius: scaleSpacing(16),
    backgroundColor: '#0A130F',
    paddingVertical: scaleSpacing(12),
    marginLeft: scaleSpacing(8),
    alignItems: 'center',
  },
  primaryButtonDisabled: {
    opacity: 0.7,
  },
  primaryButtonText: {
    fontSize: scaleFontSize(14),
    fontWeight: '600',
    color: '#ffffff',
  },
});

export default PaymentMethods;





