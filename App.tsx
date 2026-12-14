import React, {useEffect} from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {CallScreen} from './src/screens/CallScreen';
import {ChatsScreen} from './src/screens/ChatsScreen';
import {DiscoverScreen} from './src/screens/DiscoverScreen';
import {HostPortalScreen} from './src/screens/HostPortalScreen';
import {LoginScreen} from './src/screens/LoginScreen';
import {WalletProfileScreen} from './src/screens/WalletProfileScreen';
import {AppProvider, useApp} from './src/state/AppContext';
import {MidnightColors, Radii} from './src/theme/colors';
import {useResponsive} from './src/theme/responsive';
import {TabKey} from './src/types';

const TABS: Array<{key: TabKey; label: string; icon: string}> = [
  {key: 'discover', label: 'Discover', icon: 'explore'},
  {key: 'chats', label: 'Chats', icon: 'chat-bubble'},
  {key: 'me', label: 'Me', icon: 'person'},
];

const LetsConnectShell: React.FC = () => {
  const {
    bootstrapped,
    session,
    activeTab,
    setActiveTab,
    showHostPortal,
    setShowHostPortal,
    activeChatHost,
    openChat,
    activeCall,
    endActiveCall,
    alertMessage,
    clearAlert,
  } = useApp();
  const r = useResponsive();

  // Global AlertDialog
  useEffect(() => {
    if (alertMessage) {
      Alert.alert('LetsConnect', alertMessage, [{text: 'OK', onPress: clearAlert}]);
    }
  }, [alertMessage, clearAlert]);

  // Priority BackHandler routing matching MainActivity.kt
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!session) {
        return false;
      }
      if (activeCall) {
        Alert.alert('End Voice Call?', 'Are you sure you want to end this call?', [
          {text: 'Stay', style: 'cancel'},
          {text: 'End Call', style: 'destructive', onPress: () => endActiveCall('CALLER_HANGUP')},
        ]);
        return true;
      }
      if (activeChatHost && !r.isExpanded) {
        openChat(null);
        return true;
      }
      if (showHostPortal) {
        setShowHostPortal(false);
        return true;
      }
      if (activeTab !== 'discover') {
        setActiveTab('discover');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [
    activeCall,
    activeChatHost,
    activeTab,
    endActiveCall,
    openChat,
    r.isExpanded,
    session,
    setActiveTab,
    setShowHostPortal,
    showHostPortal,
  ]);

  if (!bootstrapped) {
    return (
      <View style={styles.bootCenter}>
        <ActivityIndicator size="large" color={MidnightColors.primary} />
      </View>
    );
  }

  if (!session) {
    return <LoginScreen />;
  }

  if (activeCall) {
    return <CallScreen />;
  }

  if (showHostPortal) {
    return <HostPortalScreen />;
  }

  const renderTabContent = () => {
    if (activeTab === 'chats') {
      return <ChatsScreen />;
    }
    if (activeTab === 'me') {
      return <WalletProfileScreen />;
    }
    return <DiscoverScreen />;
  };

  return (
    <View style={[styles.shellRoot, r.useNavRail && styles.shellRow]}>
      {r.useNavRail ? (
        <View style={styles.navRail}>
          <View style={styles.lcBadge}>
            <Text style={styles.lcBadgeText}>LC</Text>
          </View>
          {TABS.map(tab => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={[styles.railItem, active && styles.railItemActive]}>
                <MaterialIcons
                  name={tab.icon}
                  size={22}
                  color={active ? MidnightColors.secondary : MidnightColors.textMuted}
                />
                <Text style={[styles.railLabel, active && styles.railLabelActive]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <View style={{flex: 1}}>{renderTabContent()}</View>

      {!r.useNavRail && !(activeTab === 'chats' && activeChatHost && !r.isExpanded) ? (
        <View style={styles.bottomBar}>
          {TABS.map(tab => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={styles.bottomTab}>
                <MaterialIcons
                  name={tab.icon}
                  size={22}
                  color={active ? MidnightColors.secondary : MidnightColors.textMuted}
                />
                <Text style={[styles.bottomLabel, active && styles.bottomLabelActive]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar backgroundColor={MidnightColors.background} barStyle="light-content" />
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
        <AppProvider>
          <LetsConnectShell />
        </AppProvider>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {flex: 1, backgroundColor: MidnightColors.background},
  bootCenter: {
    flex: 1,
    backgroundColor: MidnightColors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shellRoot: {flex: 1, backgroundColor: MidnightColors.background},
  shellRow: {flexDirection: 'row'},
  navRail: {
    width: 88,
    backgroundColor: MidnightColors.surface,
    borderRightWidth: 1,
    borderRightColor: MidnightColors.border,
    alignItems: 'center',
    paddingVertical: 18,
    gap: 14,
  },
  lcBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: MidnightColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  lcBadgeText: {color: MidnightColors.onPrimary, fontWeight: '800', fontSize: 15},
  railItem: {
    width: 68,
    paddingVertical: 10,
    borderRadius: Radii.md,
    alignItems: 'center',
    gap: 4,
  },
  railItemActive: {backgroundColor: MidnightColors.secondaryContainer},
  railLabel: {color: MidnightColors.textMuted, fontSize: 11, fontWeight: '600'},
  railLabelActive: {color: MidnightColors.secondary, fontWeight: '700'},
  bottomBar: {
    flexDirection: 'row',
    backgroundColor: MidnightColors.surface,
    borderTopWidth: 1,
    borderTopColor: MidnightColors.border,
    paddingVertical: 8,
  },
  bottomTab: {flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 48, gap: 2},
  bottomLabel: {color: MidnightColors.textMuted, fontSize: 11, fontWeight: '600'},
  bottomLabelActive: {color: MidnightColors.secondary, fontWeight: '700'},
});
