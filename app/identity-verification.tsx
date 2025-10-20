import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TextInput,
  ScrollView,
  Alert,
  Image,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Svg, Path, Circle } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { useWallet } from '@/contexts/WalletContext';
import {
  fetchVerificationStatus,
  KycFileMeta,
  KycAssetInput,
  submitIdentityInfo,
  uploadKycImages,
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
interface SelectedImageState {
  previewUri: string | null;
  asset: KycAssetInput | null;
  uploadedMeta: KycFileMeta | null;
}

const INITIAL_IMAGE_STATE: SelectedImageState = {
  previewUri: null,
  asset: null,
  uploadedMeta: null,
};

const IdentityVerificationScreen = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { currentAddress } = useWallet();

  const [name, setName] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [frontImage, setFrontImage] = useState<SelectedImageState>({ ...INITIAL_IMAGE_STATE });
  const [backImage, setBackImage] = useState<SelectedImageState>({ ...INITIAL_IMAGE_STATE });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleGoBack = () => {
    if (isSubmitting) return;
    router.back();
  };

  const ensureMediaPermission = async () => {
    if (Platform.OS === 'web') {
      return true;
    }
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== ImagePicker.PermissionStatus.GRANTED) {
      Alert.alert('提示', '请开启相册权限以上传身份证');
      return false;
    }
    return true;
  };

  const guessMimeType = (uri: string) => {
    const lower = uri.toLowerCase();
    if (lower.endsWith('.png')) return 'image/png';
    if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
    return 'image/jpeg';
  };

  const buildAsset = (uri: string, fallbackName: string, mimeType?: string | null, fileName?: string | null): KycAssetInput => {
    const extensionFromUri = uri.split('.').pop();
    const name = fileName || `${fallbackName}.${extensionFromUri || 'jpg'}`;
    return {
      uri,
      name,
      type: mimeType || guessMimeType(uri),
    };
  };

  const handlePickImage = async (field: 'front' | 'back') => {
    const granted = await ensureMediaPermission();
    if (!granted) return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        const fileSize = asset.fileSize;
        if (fileSize && fileSize > 10 * 1024 * 1024) {
          Alert.alert('提示', '图片大小不能超过10MB');
          return;
        }

        const kycAsset = buildAsset(
          asset.uri,
          field === 'front' ? 'id_front' : 'id_back',
          asset.mimeType,
          asset.fileName,
        );

        const nextState: SelectedImageState = {
          previewUri: asset.uri,
          asset: kycAsset,
          uploadedMeta: null,
        };

        if (field === 'front') {
          setFrontImage(nextState);
        } else {
          setBackImage(nextState);
        }
      }
    } catch (error) {
      Alert.alert('错误', '选择图片失败，请重试');
    }
  };

  const resolveUploadPath = (meta: KycFileMeta | null | undefined) => {
    if (!meta) return '';
    return meta.relativePath || meta.url || '';
  };

  const isIdNumberValid = useMemo(() => {
    const value = idNumber.trim();
    if (!value) return false;
    return /^\d{17}[\dXx]$/.test(value);
  }, [idNumber]);

  const isFormReady = useMemo(() => {
    return (
      name.trim().length > 0 &&
      isIdNumberValid &&
      !!frontImage.asset &&
      !!backImage.asset &&
      !isSubmitting
    );
  }, [name, isIdNumberValid, frontImage.asset, backImage.asset, isSubmitting]);

  const handleSubmit = async () => {
    if (!isFormReady) {
      Alert.alert('提示', '请填写姓名和身份证号并上传身份证图片');
      return;
    }

    const trimmedName = name.trim();
    const normalizedId = idNumber.trim().toUpperCase();

    setIsSubmitting(true);
    try {
      const uploadResult = await uploadKycImages({
        walletAddress: currentAddress,
        idFront: frontImage.asset || undefined,
        idBack: backImage.asset || undefined,
      });

      setFrontImage(prev => ({ ...prev, uploadedMeta: uploadResult.id_front || null }));
      setBackImage(prev => ({ ...prev, uploadedMeta: uploadResult.id_back || null }));

      const frontUrl = resolveUploadPath(uploadResult.id_front);
      const backUrl = resolveUploadPath(uploadResult.id_back);
      const selfieUrl = resolveUploadPath(uploadResult.id_selfie);

      if (!frontUrl || !backUrl) {
        throw new Error('上传结果缺少身份证图片地址，请重试');
      }

      await submitIdentityInfo(currentAddress, {
        real_name: trimmedName,
        id_number: normalizedId,
        id_front_url: frontUrl,
        id_back_url: backUrl,
        id_selfie_url: selfieUrl || undefined,
      });

      await fetchVerificationStatus(currentAddress).catch(() => undefined);

      Alert.alert('提交成功', '您的身份验证请求已提交，我们将尽快审核。', [
        {
          text: '确定',
          onPress: () => router.replace('/C2C/merchant-application'),
        },
      ]);
    } catch (error: any) {
      const message = error?.message || '提交失败，请稍后重试';
      Alert.alert('提示', message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const BackArrowIcon = () => (
    <Svg width="28" height="30" viewBox="0 0 23 24" fill="none">
      <Path
        d="M13.2309 19.803L5.24253 12.3146C5.23203 12.3041 5.2208 12.2938 5.2103 12.2823C5.20672 12.2793 5.20361 12.2762 5.20054 12.2726C5.19858 12.2708 5.19701 12.2689 5.19566 12.2667C5.10429 12.1687 5.0411 12.0472 5.01306 11.9162C5.01005 11.9054 5.00818 11.8951 5.0072 11.8839C5.00663 11.8823 5.00663 11.8797 5.0072 11.8781C5.0072 11.8681 5.0043 11.8588 5.0033 11.8488C5.00279 11.8458 5.00279 11.843 5.0033 11.84L5.00037 11.8136V11.8009C4.99988 11.7938 4.99988 11.7866 5.00037 11.7795V11.7443C4.9999 11.7371 4.9999 11.73 5.00037 11.7228V11.7101L5.0033 11.6847C5.00279 11.6814 5.00279 11.6783 5.0033 11.675C5.0033 11.665 5.0032 11.6557 5.0072 11.6457C5.00673 11.6441 5.00673 11.6424 5.0072 11.6408C5.00826 11.63 5.01013 11.619 5.01306 11.6086V11.6056C5.04145 11.474 5.10456 11.3523 5.19566 11.2531C5.19566 11.2531 5.19854 11.2502 5.20054 11.2492L5.21616 11.2336L5.23081 11.219L13.2299 3.7198C13.301 3.64868 13.3857 3.59251 13.4789 3.55478C13.5721 3.51706 13.6713 3.49845 13.7719 3.5001C13.8724 3.50176 13.9719 3.52377 14.0638 3.56455C14.1558 3.60532 14.2382 3.66396 14.307 3.73738C14.3757 3.8108 14.4295 3.89781 14.4642 3.99223C14.4988 4.08666 14.5141 4.18668 14.5091 4.28712C14.5041 4.38757 14.4787 4.4866 14.4349 4.57713C14.3911 4.66767 14.3299 4.74815 14.2542 4.81441L6.83903 11.7638L14.2542 18.7123C14.3299 18.7785 14.3911 18.86 14.4349 18.9505C14.4787 19.0411 14.5041 19.1391 14.5091 19.2396C14.5141 19.34 14.4988 19.441 14.4642 19.5354C14.4295 19.6299 14.3757 19.7159 14.307 19.7893C14.2382 19.8627 14.1558 19.9214 14.0638 19.9621C13.9719 20.0029 13.8724 20.0249 13.7719 20.0266C13.6713 20.0282 13.5721 20.0096 13.4789 19.9719C13.3857 19.9342 13.301 19.878 13.2299 19.8069L13.2309 19.803Z"
        fill="#0A130F"
      />
    </Svg>
  );

  const CameraIcon = () => (
    <Svg width="51" height="51" viewBox="0 0 51 51" fill="none">
      <Circle cx="25.5" cy="25.5" r="25.5" fill="#21C161" />
      <Path
        d="M34.9935 20.5464L34.991 20.5489C34.4828 20.0228 33.7811 19.7335 33.0522 19.7485H30.6672L30.1193 18.2972C29.9631 17.9356 29.7102 17.6239 29.3879 17.3995C29.0681 17.1551 28.6813 17.0154 28.2821 17.0005H22.8055C22.4088 17.013 22.0245 17.1526 21.7121 17.3995C21.3873 17.6239 21.1344 17.9356 20.9758 18.2972L20.3807 19.7485H17.9461C17.2172 19.7335 16.5156 20.0228 16.0073 20.5489C15.4842 21.0601 15.1966 21.7658 15.2115 22.4964V32.1442C15.1966 32.8773 15.4842 33.583 16.0073 34.0942C16.5156 34.6204 17.2172 34.9096 17.9461 34.8947H33.0547C33.7811 34.8997 34.4803 34.6104 34.9935 34.0942C35.5067 33.578 35.7943 32.8748 35.7893 32.1442V22.4964C35.8042 21.7633 35.5166 21.0576 34.9935 20.5464ZM25.5004 31.6954C23.0038 31.6954 20.9782 29.6606 20.9782 27.1495C20.9782 24.6384 23.0013 22.6011 25.4979 22.6011C27.9945 22.6011 30.0201 24.6359 30.0201 27.147C30.0127 29.6556 27.9945 31.6879 25.5004 31.6954ZM25.5004 24.1472C23.822 24.1472 22.4633 25.5162 22.4633 27.2019C22.4633 28.89 23.8244 30.2565 25.5004 30.2565C27.1789 30.2565 28.5375 28.8876 28.5375 27.2019C28.5449 26.389 28.2276 25.6084 27.6549 25.0349C27.0847 24.4589 26.3087 24.1397 25.5004 24.1472Z"
        fill="white"
      />
    </Svg>
  );

  const renderUploadSlot = (
    title: string,
    subtitle: string,
    placeholder: SelectedImageState,
    onPress: () => void,
  ) => (
    <TouchableOpacity style={styles.uploadContainer} onPress={onPress}>
      {placeholder.previewUri ? (
        <Image source={{ uri: placeholder.previewUri }} style={styles.uploadPreview} resizeMode="cover" />
      ) : (
        <CameraIcon />
      )}
      <Text style={styles.uploadTitle}>{title}</Text>
      <Text style={styles.uploadSubtitle}>{subtitle}</Text>
      {placeholder.uploadedMeta ? (
        <Text style={styles.uploadSuccess}>上传成功</Text>
      ) : null}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={C2C_COLORS.bgPrimary} translucent />

      <View style={styles.header}>
        <TouchableOpacity style={getC2CTouchableStyle(styles.backButton)} onPress={handleGoBack}
          disabled={isSubmitting}
        >
          <BackArrowIcon />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>认证商家</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.contentContainer, { paddingBottom: (insets?.bottom || 0) + 100 }]}
      >
        <Text style={styles.subtitle}>请使用您的手持身份证上传您的身份证正反面照片。</Text>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>姓名</Text>
          <TextInput
            style={styles.textInput}
            placeholder="请输入身份证姓名"
            placeholderTextColor={C2C_COLORS.textSecondary}
            value={name}
            editable={!isSubmitting}
            onChangeText={setName}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>证件号码</Text>
          <TextInput
            style={styles.textInput}
            placeholder="请输入身份证号码"
            placeholderTextColor={C2C_COLORS.textSecondary}
            value={idNumber}
            editable={!isSubmitting}
            onChangeText={setIdNumber}
            autoCapitalize="characters"
          />
        </View>

        {renderUploadSlot(
          '上传手持身份证人面像',
          '支持JPG、JPGE、PNG格式，图片大小不能超过5MB',
          frontImage,
          () => handlePickImage('front'),
        )}

        {renderUploadSlot(
          '上传手持身份证国徽面',
          '支持JPG、JPGE、PNG格式，图片大小不能超过5MB',
          backImage,
          () => handlePickImage('back'),
        )}

        <Text style={styles.requirementTitle}>拍摄手持身份证的三要素</Text>
        <Text style={styles.requirementText}>
          {`1、脸部清晰无遮挡;
2、身份证全部信息清晰无遮挡;
3、完全露出双手手臂。`}
        </Text>
      </ScrollView>

      <View style={[styles.bottomContainer, { paddingBottom: 20 + (insets?.bottom || 0) }]}>
        <TouchableOpacity
          style={getC2CButtonStyle({
            variant: 'primary',
            size: 'large',
            fullWidth: true,
            disabled: !isFormReady,
          })}
          onPress={handleSubmit}
          disabled={!isFormReady}
        >
          {isSubmitting ? (
            <ActivityIndicator color={C2C_COLORS.textInverse} />
          ) : (
            <Text style={getC2CButtonTextStyle({ variant: 'primary', size: 'large' })}>
              开始上传
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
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
    justifyContent: 'space-between',
    paddingHorizontal: C2C_SPACING.pageHorizontal,
    paddingTop: 30,
    paddingBottom: C2C_SPACING.cardPadding,
    minHeight: 44,
  },
  backButton: {
    width: 23,
    height: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: C2C_FONTS.titleSmall,
    fontWeight: 'bold',
    color: C2C_COLORS.textPrimary,
    lineHeight: 24,
  },
  headerRight: {
    width: 23,
    height: 23,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingLeft: 14,
    paddingRight: 15,
    paddingTop: 0,
  },
  subtitle: {
    fontSize: C2C_FONTS.bodyLarge,
    fontWeight: 'bold',
    color: C2C_COLORS.textPrimary,
    lineHeight: 19,
    marginTop: C2C_SPACING.sectionGap,
    marginBottom: 14,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: C2C_COLORS.bgSecondary,
    borderRadius: C2C_SPACING.smallGap,
    paddingLeft: 14,
    paddingRight: 15,
    paddingVertical: C2C_SPACING.cardPadding,
    marginBottom: C2C_SPACING.smallGap,
    minHeight: 52,
  },
  inputLabel: {
    fontSize: C2C_FONTS.bodyMedium + 1,
    fontWeight: 'bold',
    color: C2C_COLORS.textPrimary,
    lineHeight: 22,
  },
  textInput: {
    flex: 1,
    fontSize: C2C_FONTS.label,
    color: C2C_COLORS.textPrimary,
    lineHeight: 20,
    textAlign: 'right',
    marginLeft: 10,
  },
  uploadContainer: {
    backgroundColor: C2C_COLORS.bgSecondary,
    borderRadius: C2C_SPACING.smallGap,
    paddingTop: C2C_SPACING.sectionGap,
    paddingBottom: C2C_SPACING.sectionGap + 4,
    paddingLeft: 54,
    paddingRight: 56,
    marginTop: C2C_SPACING.smallGap,
    marginBottom: C2C_SPACING.smallGap,
    alignItems: 'center',
  },
  uploadTitle: {
    fontSize: C2C_FONTS.bodyLarge,
    fontWeight: 'bold',
    color: C2C_COLORS.textPrimary,
    lineHeight: 19,
    marginTop: 19,
    textAlign: 'center',
  },
  uploadSubtitle: {
    fontSize: 10,
    color: C2C_COLORS.textSecondary,
    lineHeight: 12,
    marginTop: 9,
    textAlign: 'center',
  },
  uploadPreview: {
    width: 120,
    height: 80,
    borderRadius: C2C_SPACING.smallGap,
  },
  uploadSuccess: {
    marginTop: C2C_SPACING.smallGap,
    fontSize: C2C_FONTS.bodySmall,
    color: C2C_COLORS.success,
  },
  requirementTitle: {
    fontSize: C2C_FONTS.bodyLarge,
    fontWeight: 'bold',
    color: C2C_COLORS.textPrimary,
    lineHeight: 19,
    marginTop: C2C_SPACING.sectionGap,
    marginBottom: 13,
  },
  requirementText: {
    fontSize: C2C_FONTS.bodySmall,
    color: C2C_COLORS.textSecondary,
    lineHeight: 18,
    width: 166,
    marginLeft: 2,
  },
  bottomContainer: {
    backgroundColor: C2C_COLORS.bgPrimary,
    paddingHorizontal: 26,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: C2C_COLORS.borderLight,
  },
});

export default IdentityVerificationScreen;












