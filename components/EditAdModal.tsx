import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import type {
  SellOrder,
  BuyOrder,
  EditSellOrderParams,
  EditBuyOrderParams,
} from '@/utils/teamLeaderAds';

interface EditAdModalProps {
  visible: boolean;
  order: SellOrder | BuyOrder | null;
  orderType: 'sell' | 'buy';
  onClose: () => void;
  onSave: (params: EditSellOrderParams | EditBuyOrderParams) => Promise<void>;
}

export default function EditAdModal({
  visible,
  order,
  orderType,
  onClose,
  onSave,
}: EditAdModalProps) {
  const [formData, setFormData] = useState({
    price_per_lif: '',
    min_trade_amount: '',
    max_trade_amount: '',
    description: '',
    payment_timeout_minutes: '',
    confirm_timeout_minutes: '',
    expires_hours: '',
  });
  const [saving, setSaving] = useState(false);

  // 检查是否有进行中的交易
  const hasPendingTrades = order && orderType === 'sell'
    ? parseFloat((order as SellOrder).pending_amount) > 0
    : order && orderType === 'buy'
    ? parseFloat((order as BuyOrder).pending_cny_amount) > 0
    : false;

  // 当订单改变时，更新表单数据
  useEffect(() => {
    if (order) {
      if (orderType === 'sell') {
        const sellOrder = order as SellOrder;
        setFormData({
          price_per_lif: sellOrder.price_per_lif || '',
          min_trade_amount: sellOrder.min_trade_amount || '',
          max_trade_amount: sellOrder.max_trade_amount || '',
          description: sellOrder.description || '',
          payment_timeout_minutes: sellOrder.payment_timeout_minutes?.toString() || '',
          confirm_timeout_minutes: sellOrder.confirm_timeout_minutes?.toString() || '',
          expires_hours: '',
        });
      } else {
        const buyOrder = order as BuyOrder;
        setFormData({
          price_per_lif: buyOrder.price_per_lif || '',
          min_trade_amount: buyOrder.min_trade_amount || '',
          max_trade_amount: '',
          description: buyOrder.description || '',
          payment_timeout_minutes: buyOrder.payment_timeout_minutes?.toString() || '',
          confirm_timeout_minutes: '',
          expires_hours: '',
        });
      }
    }
  }, [order, orderType]);

  const handleSave = async () => {
    if (!order) return;

    // 验证必填项
    if (!formData.price_per_lif) {
      Alert.alert('提示', '请输入单价');
      return;
    }

    if (!formData.min_trade_amount) {
      Alert.alert('提示', '请输入最小交易金额');
      return;
    }

    // 检查有进行中交易时不能修改单价
    if (hasPendingTrades && formData.price_per_lif !== order.price_per_lif) {
      Alert.alert('提示', '存在进行中的交易，无法修改单价');
      return;
    }

    setSaving(true);

    try {
      const params: any = {};

      // 只添加有变化的字段
      if (formData.price_per_lif && formData.price_per_lif !== order.price_per_lif) {
        params.price_per_lif = formData.price_per_lif;
      }

      if (orderType === 'sell') {
        const sellOrder = order as SellOrder;

        if (formData.min_trade_amount && formData.min_trade_amount !== sellOrder.min_trade_amount) {
          params.min_trade_amount = parseFloat(formData.min_trade_amount);
        }

        if (formData.max_trade_amount && formData.max_trade_amount !== sellOrder.max_trade_amount) {
          params.max_trade_amount = parseFloat(formData.max_trade_amount);
        }

        if (formData.description !== sellOrder.description) {
          params.description = formData.description;
        }

        if (formData.payment_timeout_minutes && formData.payment_timeout_minutes !== sellOrder.payment_timeout_minutes?.toString()) {
          params.payment_timeout_minutes = parseInt(formData.payment_timeout_minutes, 10);
        }

        if (formData.confirm_timeout_minutes && formData.confirm_timeout_minutes !== sellOrder.confirm_timeout_minutes?.toString()) {
          params.confirm_timeout_minutes = parseInt(formData.confirm_timeout_minutes, 10);
        }

        if (formData.expires_hours) {
          params.expires_hours = parseInt(formData.expires_hours, 10);
        }
      } else {
        const buyOrder = order as BuyOrder;

        if (formData.min_trade_amount && formData.min_trade_amount !== buyOrder.min_trade_amount) {
          params.min_amount = formData.min_trade_amount;
        }

        if (formData.max_trade_amount) {
          params.max_amount = formData.max_trade_amount;
        }

        if (formData.description !== buyOrder.description) {
          params.description = formData.description;
        }

        if (formData.payment_timeout_minutes && formData.payment_timeout_minutes !== buyOrder.payment_timeout_minutes?.toString()) {
          params.payment_timeout_minutes = parseInt(formData.payment_timeout_minutes, 10);
        }
      }

      // 如果没有任何变化
      if (Object.keys(params).length === 0) {
        Alert.alert('提示', '没有任何修改');
        onClose();
        return;
      }

      await onSave(params);
    } catch (error) {
      // 错误已在父组件处理
      console.error('保存失败:', error);
    } finally {
      setSaving(false);
    }
  };

  if (!order) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalContainer}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* 标题栏 */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>编辑广告</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Text style={styles.closeIcon}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* 订单信息 */}
            <View style={styles.orderInfo}>
              <Text style={styles.orderInfoText}>订单号: {order.order_no}</Text>
              <Text style={styles.orderInfoText}>
                币种: {order.asset_symbol}
              </Text>
            </View>

            {/* 表单 */}
            <ScrollView style={styles.form}>
              {/* 单价 */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>
                  单价 (CNY) <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    hasPendingTrades && styles.inputDisabled,
                  ]}
                  value={formData.price_per_lif}
                  onChangeText={(text) =>
                    setFormData({ ...formData, price_per_lif: text })
                  }
                  placeholder="请输入单价"
                  keyboardType="decimal-pad"
                  editable={!hasPendingTrades}
                />
                {hasPendingTrades && (
                  <Text style={styles.warningText}>
                    存在进行中的交易，无法修改单价
                  </Text>
                )}
              </View>

              {/* 最小限额 */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>
                  最小交易金额 (CNY) <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  value={formData.min_trade_amount}
                  onChangeText={(text) =>
                    setFormData({ ...formData, min_trade_amount: text })
                  }
                  placeholder="请输入最小交易金额"
                  keyboardType="decimal-pad"
                />
              </View>

              {/* 最大限额 */}
              {orderType === 'sell' && (
                <View style={styles.formGroup}>
                  <Text style={styles.label}>最大交易金额 (CNY)</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.max_trade_amount}
                    onChangeText={(text) =>
                      setFormData({ ...formData, max_trade_amount: text })
                    }
                    placeholder="请输入最大交易金额"
                    keyboardType="decimal-pad"
                  />
                </View>
              )}

              {/* 订单描述 */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>订单描述</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={formData.description}
                  onChangeText={(text) =>
                    setFormData({ ...formData, description: text })
                  }
                  placeholder="请输入订单描述（选填）"
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>

              {/* 付款超时 */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>付款超时 (分钟)</Text>
                <TextInput
                  style={styles.input}
                  value={formData.payment_timeout_minutes}
                  onChangeText={(text) =>
                    setFormData({ ...formData, payment_timeout_minutes: text })
                  }
                  placeholder={orderType === 'sell' ? '10-30分钟' : '5-120分钟'}
                  keyboardType="number-pad"
                />
              </View>

              {/* 确认超时（仅卖单） */}
              {orderType === 'sell' && (
                <View style={styles.formGroup}>
                  <Text style={styles.label}>确认超时 (分钟)</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.confirm_timeout_minutes}
                    onChangeText={(text) =>
                      setFormData({ ...formData, confirm_timeout_minutes: text })
                    }
                    placeholder="5-10080分钟"
                    keyboardType="number-pad"
                  />
                </View>
              )}

              {/* 有效期（仅卖单） */}
              {orderType === 'sell' && (
                <View style={styles.formGroup}>
                  <Text style={styles.label}>延长有效期 (小时)</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.expires_hours}
                    onChangeText={(text) =>
                      setFormData({ ...formData, expires_hours: text })
                    }
                    placeholder="1-720小时，0表示永久有效"
                    keyboardType="number-pad"
                  />
                  <Text style={styles.helperText}>
                    修改有效期可恢复已过期的订单
                  </Text>
                </View>
              )}
            </ScrollView>

            {/* 底部按钮 */}
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={onClose}
              >
                <Text style={styles.cancelButtonText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.saveButton, saving && styles.buttonDisabled]}
                onPress={handleSave}
                disabled={saving}
              >
                <Text style={styles.saveButtonText}>
                  {saving ? '保存中...' : '保存'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0A130F',
  },
  closeButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIcon: {
    fontSize: 20,
    color: '#6B7280',
    fontWeight: '400',
  },
  orderInfo: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#F5F5F5',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  orderInfoText: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 4,
  },
  form: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#0A130F',
    marginBottom: 8,
  },
  required: {
    color: '#EF4444',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0A130F',
    backgroundColor: '#FFFFFF',
  },
  inputDisabled: {
    backgroundColor: '#F5F5F5',
    color: '#9CA3AF',
  },
  textArea: {
    height: 100,
    paddingTop: 10,
    textAlignVertical: 'top',
  },
  helperText: {
    marginTop: 6,
    fontSize: 12,
    color: '#9CA3AF',
    lineHeight: 16,
  },
  warningText: {
    marginTop: 6,
    fontSize: 12,
    color: '#F97316',
    lineHeight: 16,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    backgroundColor: '#FFFFFF',
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#6B7280',
  },
  saveButton: {
    backgroundColor: '#22C55E',
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});
