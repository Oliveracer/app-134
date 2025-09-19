import React from 'react';
import { View, Text, TouchableOpacity, Modal, Image, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface BackupPromptModalProps {
  visible: boolean;
  onClose: () => void;
  onBackup: () => void;
}

const { width, height } = Dimensions.get('window');

const BackupPromptModal: React.FC<BackupPromptModalProps> = ({
  visible,
  onClose,
  onBackup,
}) => {
  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      {/* 透明黑色背景遮罩 */}
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
        }}
      >
        {/* 全屏下半部分弹窗容器 */}
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            width: '100%',
            height: '50%',
            backgroundColor: '#fff',
            borderTopLeftRadius: 50,
            borderTopRightRadius: 50,
            elevation: 20,
            shadowColor: '#000',
            shadowOffset: {
              width: 0,
              height: -10,
            },
            shadowOpacity: 0.25,
            shadowRadius: 20,
          }}
        >
          {/* 顶部渐变背景区域 */}
          <View style={{ height: height * 0.15, position: 'relative' }}>
            <Image
              source={require('@/assets/images/Rectangle 5239.png')}
              style={{
                width: '100%',
                height: '100%',
                resizeMode: 'cover',
              }}
            />
            {/* 关闭按钮 */}
            <TouchableOpacity
              style={{
                position: 'absolute',
                top: 20,
                left: 20,
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: 'rgba(255, 255, 255, 0.2)',
                justifyContent: 'center',
                alignItems: 'center',
              }}
              onPress={onClose}
            >
              <Text style={{ color: 'white', fontSize: 18, fontWeight: 'bold' }}>×</Text>
            </TouchableOpacity>
          </View>

          {/* 中间内容区域 */}
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'flex-start',
              paddingHorizontal: 20,
              marginTop: -90,
            }}
          >
            {/* 中间图片 */}
            <Image
              source={require('@/assets/images/Group 1000006777.png')}
              style={{
                width: 100,
                height: 100,
                marginBottom: 15,
                resizeMode: 'contain',
              }}
            />
            
            {/* 标题文本 */}
            <Text
              style={{
                fontSize: 22,
                fontWeight: '700',
                color: '#1a1a1a',
                textAlign: 'center',
                marginBottom: 8,
                letterSpacing: 0.5,
              }}
            >
              钱包创建成功！
            </Text>
            
            {/* 描述文本 */}
            <Text
              style={{
                fontSize: 15,
                color: '#555',
                textAlign: 'center',
                lineHeight: 22,
                marginBottom: 20,
                fontWeight: '400',
              }}
            >
              强烈建议您在使用钱包前做好备份，导出助记词
            </Text>
          </View>

          {/* 底部按钮区域 */}
          <View
            style={{
              paddingHorizontal: 20,
              paddingBottom: 25,
              gap: 12,
            }}
          >
            {/* 去备份按钮 */}
            <TouchableOpacity
              onPress={onBackup}
              style={{
                alignItems: 'center',
              }}
            >
              <Image
                source={require('@/assets/images/Group 1000006906.png')}
                style={{
                  width: '100%',
                  height: 50,
                  resizeMode: 'contain',
                }}
              />
            </TouchableOpacity>

            {/* 稍后备份按钮 */}
            <TouchableOpacity
              onPress={onClose}
              style={{
                alignItems: 'center',
              }}
            >
              <Image
                source={require('@/assets/images/Group 1000006904.png')}
                style={{
                  width: '100%',
                  height: 50,
                  resizeMode: 'contain',
                }}
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default BackupPromptModal;