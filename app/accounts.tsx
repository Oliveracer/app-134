import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Card } from 'react-native-elements';
import { useWallet } from '../contexts/WalletContext';
import { formatAddress } from '../utils/format';
import { useColorScheme } from '@/hooks/useColorScheme';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';

export default function AccountsScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { accounts, currentAddress, setCurrentAddress, setWalletMode, isLoading } = useWallet();
  const [selectedAddress, setSelectedAddress] = React.useState<string>(currentAddress);

  const handleSelectAccount = (address: string) => {
    setSelectedAddress(address);
  };

  const handleConfirmSelection = async () => {
    if (selectedAddress !== currentAddress) {
      await setCurrentAddress(selectedAddress);
      await setWalletMode('internal');
    }
    router.back();
  };

  const handleCreateAccount = () => {
    router.push('/create-account');
  };

  // 监听路由参数，如果是从创建账户页面跳转过来的，自动选中新创建的账户
  React.useEffect(() => {
    if (accounts.length > 0 && selectedAddress === currentAddress) {
      // 如果有新账户且当前还是默认选中，选中最新的账户
      const latestAccount = accounts.reduce((latest, account) => 
        account.createdAt > latest.createdAt ? account : latest
      );
      setSelectedAddress(latestAccount.address);
    }
  }, [accounts]);

  const renderAccount = ({ item }: { item: typeof accounts[0] }) => {
    const isSelected = selectedAddress === item.address;
    const isCurrent = currentAddress === item.address;
    
    return (
      <TouchableOpacity
        style={[
          styles.accountItem, 
          isSelected && styles.selectedAccount,
          isCurrent && styles.currentAccount
        ]}
        onPress={() => handleSelectAccount(item.address)}
      >
        <View style={styles.accountInfo}>
          <ThemedText style={styles.accountName}>{item.name}</ThemedText>
          <Text style={[styles.accountAddress, { color: isDark ? '#8899AA' : '#718096' }]}>
            {formatAddress(item.address)}
          </Text>
          {isCurrent && (
            <Text style={[styles.currentLabel, { color: '#48BB78' }]}>当前使用</Text>
          )}
        </View>
        {isSelected && (
          <Ionicons name="radio-button-on" size={24} color="#8b5cf6" />
        )}
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#8b5cf6" />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <LinearGradient
        colors={isDark ? ['#2d1b69', '#5b21b6', '#7c3aed'] : ['#ffffff', '#ffffff', '#ffffff']}
        style={styles.header}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.title}>内部钱包账户</Text>
      </LinearGradient>

      <View style={styles.content}>
        <View style={styles.listContainer}>
          {accounts.length === 0 ? (
            <Card containerStyle={[styles.emptyCard, { backgroundColor: isDark ? '#1a1a2e' : '#fff' }]}>
              <View style={styles.emptyContent}>
                <Ionicons
                  name="wallet-outline"
                  size={64}
                  color={isDark ? '#8899AA' : '#CBD5E0'}
                />
                <ThemedText style={styles.emptyText}>还没有创建账户</ThemedText>
                <ThemedText style={styles.emptySubText}>
                  点击下方按钮创建您的第一个账户
                </ThemedText>
              </View>
            </Card>
          ) : (
            <FlatList
              data={accounts}
              renderItem={renderAccount}
              keyExtractor={(item) => item.address}
              contentContainerStyle={styles.listContent}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>

        <View style={styles.bottomButtons}>
          <TouchableOpacity
            style={styles.createButton}
            onPress={handleCreateAccount}
          >
            <LinearGradient
              colors={['#8b5cf6', '#6b21a8']}
              style={styles.createButtonGradient}
            >
              <Ionicons name="add-circle-outline" size={24} color="white" />
              <Text style={styles.createButtonText}>创建账户</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.confirmButton}
            onPress={handleConfirmSelection}
          >
            <LinearGradient
              colors={['#48BB78', '#38A169']}
              style={styles.confirmButtonGradient}
            >
              <Ionicons name="checkmark" size={24} color="white" />
              <Text style={styles.confirmButtonText}>确定</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  content: {
    flex: 1,
    padding: 20,
    paddingBottom: 0,
  },
  listContainer: {
    flex: 1,
    marginBottom: 100,
  },
  listContent: {
    paddingBottom: 140,
  },
  accountItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    borderRadius: 12,
  },
  selectedAccount: {
    borderWidth: 2,
    borderColor: '#8b5cf6',
  },
  currentAccount: {
    backgroundColor: 'rgba(72, 187, 120, 0.1)',
  },
  accountInfo: {
    flex: 1,
  },
  accountName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  accountAddress: {
    fontSize: 14,
  },
  separator: {
    height: 12,
  },
  emptyCard: {
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    padding: 40,
  },
  emptyContent: {
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubText: {
    fontSize: 14,
    textAlign: 'center',
    opacity: 0.7,
  },
  currentLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  bottomButtons: {
    position: 'absolute',
    bottom: 45,
    left: 20,
    right: 20,
    flexDirection: 'row',
    gap: 12,
  },
  confirmButton: {
    flex: 1,
  },
  confirmButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
  },
  confirmButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  createButton: {
    flex: 1,
  },
  createButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
  },
  createButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});