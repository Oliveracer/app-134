import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useWallet } from '@/contexts/WalletContext';
import { ToastManager } from '@/utils/toast';
import {
  createPaymentMethod,
  uploadPaymentMethodQrCode,
  type CreatePaymentMethodPayload,
} from '@/utils/ctoc';
import {
  C2C_SPACING,
  C2C_FONTS,
  C2C_COLORS,
  getC2CInputStyle,
  getC2CButtonStyle,
  getC2CButtonTextStyle,
  getC2CTouchableStyle,
} from '@/utils/c2cResponsive';

const AddWeChat = () => {
  const { currentAddress } = useWallet();
  const [formData, setFormData] = useState({
    accountName: '',
    accountNumber: '',
    qrCodeUrl: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingQr, setIsUploadingQr] = useState(false);

  const handleGoBack = () => {
    router.back();
  };

  const updateField = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handlePickQrCode = async () => {
    if (!currentAddress) {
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

    const formDataUpload = new FormData();
    const fileName = asset.fileName || `qr_code_${Date.now()}.jpg`;
    const mimeType = asset.type || asset.mimeType || 'image/jpeg';

    formDataUpload.append('qr_code', {
      uri: asset.uri,
      name: fileName,
      type: mimeType,
    } as any);

    setIsUploadingQr(true);

    try {
      const uploadResult = await uploadPaymentMethodQrCode(currentAddress, formDataUpload);
      updateField('qrCodeUrl', uploadResult.url);
      ToastManager.success({ title: '二维码上传成功' });
    } catch (error) {
      ToastManager.error({
        title: '二维码上传失败',
        message: error instanceof Error ? error.message : '请检查网络后重试',
      });
    } finally {
      setIsUploadingQr(false);
    }
  };

  const handleReuploadQrCode = () => {
    handlePickQrCode();
  };

  const handleSave = async () => {
    if (!currentAddress) {
      ToastManager.info({ title: '请先连接钱包' });
      return;
    }

    // 验证必填字段
    if (!formData.accountName.trim()) {
      ToastManager.error({ title: '请输入姓名' });
      return;
    }

    if (!formData.accountNumber.trim()) {
      ToastManager.error({ title: '请输入微信账号' });
      return;
    }

    setIsSubmitting(true);

    try {
      const payload: CreatePaymentMethodPayload = {
        method_type: 'wechat',
        method_name: '微信',
        account_name: formData.accountName.trim(),
        account_number: formData.accountNumber.trim(),
        qr_code_url: formData.qrCodeUrl || undefined,
      };

      await createPaymentMethod(currentAddress, payload);
      ToastManager.success({ title: '微信添加成功' });

      // 返回到收款方式列表页面
      router.back();
      router.back();
    } catch (error) {
      ToastManager.error({
        title: '添加失败',
        message: error instanceof Error ? error.message : '请稍后再试',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={C2C_COLORS.bgPrimary} />

      {/* 顶部导航栏 */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleGoBack} style={getC2CTouchableStyle(styles.backButton)}>
          <Ionicons name="chevron-back" size={24} color={C2C_COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>编辑微信</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 姓名 */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>姓名</Text>
          <TextInput
            style={getC2CInputStyle()}
            placeholder="石璐璐"
            placeholderTextColor={C2C_COLORS.textTertiary}
            value={formData.accountName}
            onChangeText={(value) => updateField('accountName', value)}
          />
          <Text style={styles.hint}>
            您必须使用的真实姓名。C2C加密货币兑换转账。若提供错误。请更新您的账户姓名后再试。
          </Text>
        </View>

        {/* 微信账号 */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>微信账号</Text>
          <TextInput
            style={getC2CInputStyle()}
            placeholder="18290713727"
            placeholderTextColor={C2C_COLORS.textTertiary}
            value={formData.accountNumber}
            onChangeText={(value) => updateField('accountNumber', value)}
            keyboardType="default"
          />
        </View>

        {/* 收款二维码(选填) */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>收款二维码(选填)</Text>
          {formData.qrCodeUrl ? (
            <View style={styles.qrCodePreview}>
              <View style={styles.qrCodeContainer}>
                <View style={styles.qrCodeHeader}>
                  <Text style={styles.qrCodeHeaderText}>
                    扫一扫向我付钱 <Text style={styles.qrCodeCheckmark}>✓</Text>
                  </Text>
                </View>
                <Image
                  source={{ uri: formData.qrCodeUrl }}
                  style={styles.qrCodeImage}
                  resizeMode="cover"
                />
                <Text style={styles.qrCodeFooter}>微信收款码</Text>
              </View>
              <TouchableOpacity onPress={handleReuploadQrCode} style={styles.reuploadButton}>
                <Text style={styles.reuploadButtonText}>重新上传</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.uploadButton}
              onPress={handlePickQrCode}
              disabled={isUploadingQr}
            >
              {isUploadingQr ? (
                <ActivityIndicator size="small" color={C2C_COLORS.textSecondary} />
              ) : (
                <>
                  <Ionicons name="cloud-upload-outline" size={32} color={C2C_COLORS.textSecondary} />
                  <Text style={styles.uploadText}>上传</Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>

        {/* 提示信息 */}
        <View style={styles.noticeBox}>
          <View style={styles.noticeIcon}>
            <View style={styles.noticeDot} />
          </View>
          <Text style={styles.noticeText}>
            提醒:请确保您的付款姓名与上传，且这些名您的账号匹配这是一个一次性的验证步骤。使用第三方账户可能会导致您的订单失败。若因您的账号是企业帐户，若所提供的收款方信息与实际收款信息不符合，您的账号将被永久禁用。
          </Text>
        </View>
      </ScrollView>

      {/* 底部保存按钮 */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={getC2CButtonStyle({
            variant: 'primary',
            size: 'large',
            fullWidth: true,
            disabled: isSubmitting,
          })}
          onPress={handleSave}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color={C2C_COLORS.textInverse} />
          ) : (
            <Text style={getC2CButtonTextStyle({ variant: 'primary', size: 'large' })}>
              保存
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C2C_COLORS.bgPrimary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: C2C_SPACING.pageHorizontal,
    paddingVertical: C2C_SPACING.itemGap,
    backgroundColor: C2C_COLORS.bgPrimary,
    borderBottomWidth: 1,
    borderBottomColor: C2C_COLORS.borderLight,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: C2C_FONTS.bodyLarge,
    fontWeight: '600',
    color: C2C_COLORS.textPrimary,
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: C2C_SPACING.pageHorizontal,
    paddingTop: C2C_SPACING.sectionGap,
    paddingBottom: 100,
  },
  formGroup: {
    marginBottom: C2C_SPACING.sectionGap,
  },
  label: {
    fontSize: C2C_FONTS.bodyMedium,
    fontWeight: '600',
    color: C2C_COLORS.textPrimary,
    marginBottom: C2C_SPACING.itemGap,
  },
  hint: {
    fontSize: C2C_FONTS.caption,
    color: C2C_COLORS.textSecondary,
    marginTop: C2C_SPACING.smallGap,
    lineHeight: C2C_FONTS.caption * 1.5,
  },
  uploadButton: {
    backgroundColor: C2C_COLORS.bgSecondary,
    borderRadius: C2C_SPACING.smallGap,
    paddingVertical: C2C_SPACING.sectionGap,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadText: {
    fontSize: C2C_FONTS.bodySmall,
    color: C2C_COLORS.textSecondary,
    marginTop: C2C_SPACING.tinyGap,
  },
  qrCodePreview: {
    alignItems: 'center',
  },
  qrCodeContainer: {
    width: 180,
    backgroundColor: '#07C160',
    borderRadius: C2C_SPACING.itemGap,
    padding: C2C_SPACING.cardPadding,
    alignItems: 'center',
  },
  qrCodeHeader: {
    marginBottom: C2C_SPACING.itemGap,
  },
  qrCodeHeaderText: {
    fontSize: C2C_FONTS.label,
    color: C2C_COLORS.textInverse,
    fontWeight: '500',
  },
  qrCodeCheckmark: {
    fontSize: C2C_FONTS.label,
    color: C2C_COLORS.textInverse,
  },
  qrCodeImage: {
    width: 140,
    height: 140,
    backgroundColor: C2C_COLORS.bgPrimary,
    borderRadius: C2C_SPACING.smallGap,
  },
  qrCodeFooter: {
    marginTop: C2C_SPACING.itemGap,
    fontSize: C2C_FONTS.bodySmall,
    color: C2C_COLORS.textInverse,
  },
  reuploadButton: {
    marginTop: C2C_SPACING.itemGap,
  },
  reuploadButtonText: {
    fontSize: C2C_FONTS.bodyMedium,
    color: '#07C160',
    fontWeight: '500',
  },
  noticeBox: {
    flexDirection: 'row',
    backgroundColor: C2C_COLORS.bgSecondary,
    borderRadius: C2C_SPACING.smallGap,
    padding: C2C_SPACING.itemGap,
    marginTop: C2C_SPACING.smallGap,
  },
  noticeIcon: {
    marginRight: C2C_SPACING.smallGap,
    marginTop: 2,
  },
  noticeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C2C_COLORS.textPrimary,
  },
  noticeText: {
    flex: 1,
    fontSize: C2C_FONTS.caption,
    color: C2C_COLORS.textSecondary,
    lineHeight: C2C_FONTS.caption * 1.5,
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: C2C_COLORS.bgPrimary,
    paddingHorizontal: C2C_SPACING.pageHorizontal,
    paddingTop: C2C_SPACING.itemGap,
    paddingBottom: C2C_SPACING.sectionGap + 8,
    borderTopWidth: 1,
    borderTopColor: C2C_COLORS.borderLight,
  },
});

export default AddWeChat;
