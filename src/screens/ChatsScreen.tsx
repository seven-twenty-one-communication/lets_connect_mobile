import React, {useState} from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {extractApiError} from '../api/client';
import {useApp} from '../state/AppContext';
import {MidnightColors, Radii} from '../theme/colors';
import {useResponsive} from '../theme/responsive';
import {DiscoverHost, initialsFor} from '../types';

const ICEBREAKERS = [
  'Hey! Free for a quick chat?',
  'Looking for someone to talk about my day',
  'Tell me your favorite late-night topic',
];

export const ChatDetailPane: React.FC<{showBackButton?: boolean}> = ({
  showBackButton = true,
}) => {
  const {
    me,
    activeChatHost,
    chatMessages,
    openChat,
    sendChatMessage,
    startCall,
    showAlert,
  } = useApp();
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  if (!activeChatHost) {
    return (
      <View style={styles.emptyDetail}>
        <MaterialIcons name="chat-bubble" size={38} color={MidnightColors.textMuted} />
        <Text style={styles.emptyTitle}>Select a companion to start chatting</Text>
        <Text style={styles.emptySub}>
          Anonymous messages stay private and never reveal your phone number.
        </Text>
      </View>
    );
  }

  const handleSend = async (textToSend?: string) => {
    const content = (textToSend ?? draft).trim();
    if (!content || sending) {
      return;
    }
    setSending(true);
    try {
      await sendChatMessage(content);
      if (!textToSend) {
        setDraft('');
      }
    } catch (e) {
      showAlert(extractApiError(e, 'Unable to send message'));
    } finally {
      setSending(false);
    }
  };

  const statusText = !activeChatHost.isOnline
    ? 'Offline'
    : activeChatHost.isOnCall
    ? 'On Call'
    : `Online · ${activeChatHost.pricePerMinuteCoins} coins/min`;

  return (
    <KeyboardAvoidingView
      style={styles.detailRoot}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Top Bar */}
      <View style={styles.detailTopBar}>
        {showBackButton ? (
          <Pressable onPress={() => openChat(null)} style={styles.iconBtn}>
            <MaterialIcons name="arrow-back" size={22} color={MidnightColors.textPrimary} />
          </Pressable>
        ) : null}

        <View style={styles.detailAvatar}>
          <Text style={styles.detailAvatarText}>{initialsFor(activeChatHost.nickname)}</Text>
        </View>
        <View style={{flex: 1}}>
          <Text style={styles.detailName}>{activeChatHost.nickname}</Text>
          <Text style={styles.detailStatus}>{statusText}</Text>
        </View>

        <Pressable
          testID="chat_quick_call_button"
          onPress={() => startCall(activeChatHost)}
          style={styles.quickCallBtn}>
          <MaterialIcons name="call" size={20} color={MidnightColors.onPrimary} />
        </Pressable>
      </View>

      {/* Anonymity Pledge */}
      <View style={styles.pledgeBar}>
        <MaterialIcons name="lock" size={14} color={MidnightColors.secondary} />
        <Text style={styles.pledgeText}>
          Anonymous & private chat · Phone numbers are never shared
        </Text>
      </View>

      {/* Messages */}
      <FlatList
        data={chatMessages}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.msgList}
        ListEmptyComponent={
          <Text style={styles.emptyMsgs}>
            Say hello to {activeChatHost.nickname} or tap an icebreaker below.
          </Text>
        }
        renderItem={({item}) => {
          const isMine = item.senderId === me?.userId;
          return (
            <View style={[styles.bubble, isMine ? styles.bubbleMine : styles.bubbleTheirs]}>
              <Text style={styles.bubbleText}>{item.messageText}</Text>
            </View>
          );
        }}
      />

      {/* Icebreakers */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.iceRow}>
        {ICEBREAKERS.map(text => (
          <Pressable
            key={text}
            style={styles.iceChip}
            onPress={() => handleSend(text)}>
            <Text style={styles.iceText}>{text}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Composer */}
      <View style={styles.composerRow}>
        <TextInput
          testID="chat_message_input"
          value={draft}
          onChangeText={setDraft}
          placeholder={`Message ${activeChatHost.nickname}...`}
          placeholderTextColor={MidnightColors.textMuted}
          multiline
          maxLength={500}
          style={styles.composerInput}
        />
        <Pressable
          testID="chat_send_button"
          onPress={() => handleSend()}
          disabled={!draft.trim() || sending}
          style={[styles.sendBtn, (!draft.trim() || sending) && {opacity: 0.5}]}>
          <MaterialIcons name="send" size={20} color={MidnightColors.onPrimary} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
};

export const ChatsScreen: React.FC = () => {
  const {hosts, activeChatHost, openChat} = useApp();
  const r = useResponsive();

  const renderList = (isSplitPane: boolean) => (
    <ScrollView
      style={[styles.listPane, isSplitPane && {width: 340, flex: 0, borderRightWidth: 1, borderRightColor: MidnightColors.border}]}
      contentContainerStyle={{padding: r.padding}}>
      <Text style={styles.screenTitle}>Anonymous Chats</Text>
      {hosts.length === 0 ? (
        <View style={styles.emptyListCard}>
          <MaterialIcons name="chat-bubble" size={30} color={MidnightColors.textMuted} />
          <Text style={styles.emptyTitle}>No companions available</Text>
        </View>
      ) : (
        hosts.map((host: DiscoverHost) => {
          const selected = isSplitPane && activeChatHost?.userId === host.userId;
          return (
            <Pressable
              key={host.userId}
              testID={`chat_thread_${host.userId}`}
              onPress={() => openChat(host)}
              style={[styles.threadCard, selected && styles.threadCardSelected]}>
              <View style={styles.threadAvatar}>
                <Text style={styles.threadAvatarText}>{initialsFor(host.nickname)}</Text>
                <View
                  style={[
                    styles.onlineDot,
                    {backgroundColor: host.isOnline ? MidnightColors.online : MidnightColors.offline},
                  ]}
                />
              </View>
              <View style={{flex: 1}}>
                <Text style={styles.threadName}>{host.nickname}</Text>
                <Text style={styles.threadSub} numberOfLines={1}>
                  {host.languages.join(' · ')} · {host.pricePerMinuteCoins} coins/min
                </Text>
              </View>
              <MaterialIcons name="arrow-forward" size={18} color={MidnightColors.textMuted} />
            </Pressable>
          );
        })
      )}
    </ScrollView>
  );

  if (r.isExpanded) {
    return (
      <View style={styles.splitRoot}>
        {renderList(true)}
        <View style={{flex: 1}}>
          <ChatDetailPane showBackButton={false} />
        </View>
      </View>
    );
  }

  if (activeChatHost) {
    return <ChatDetailPane showBackButton={true} />;
  }

  return renderList(false);
};

const styles = StyleSheet.create({
  splitRoot: {flex: 1, flexDirection: 'row', backgroundColor: MidnightColors.background},
  listPane: {flex: 1, backgroundColor: MidnightColors.background},
  screenTitle: {color: MidnightColors.textPrimary, fontSize: 22, fontWeight: '800', marginBottom: 14},
  emptyListCard: {
    backgroundColor: MidnightColors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    padding: 28,
    alignItems: 'center',
    gap: 10,
  },
  threadCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: MidnightColors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    padding: 14,
    marginBottom: 10,
  },
  threadCardSelected: {
    borderColor: MidnightColors.secondary,
    backgroundColor: MidnightColors.secondaryContainer,
  },
  threadAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: MidnightColors.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  threadAvatarText: {color: MidnightColors.textPrimary, fontWeight: '700', fontSize: 15},
  onlineDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: MidnightColors.surface,
  },
  threadName: {color: MidnightColors.textPrimary, fontWeight: '700', fontSize: 15},
  threadSub: {color: MidnightColors.textSecondary, fontSize: 12, marginTop: 2},
  detailRoot: {flex: 1, backgroundColor: MidnightColors.background},
  emptyDetail: {
    flex: 1,
    backgroundColor: MidnightColors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  emptyTitle: {color: MidnightColors.textPrimary, fontSize: 16, fontWeight: '700', textAlign: 'center'},
  emptySub: {color: MidnightColors.textSecondary, fontSize: 13, textAlign: 'center', maxWidth: 320},
  detailTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: MidnightColors.surface,
    borderBottomWidth: 1,
    borderBottomColor: MidnightColors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  iconBtn: {width: 40, height: 40, alignItems: 'center', justifyContent: 'center'},
  detailAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: MidnightColors.surfaceLight,
    borderWidth: 1.5,
    borderColor: MidnightColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailAvatarText: {color: MidnightColors.textPrimary, fontWeight: '700', fontSize: 14},
  detailName: {color: MidnightColors.textPrimary, fontSize: 16, fontWeight: '700'},
  detailStatus: {color: MidnightColors.secondary, fontSize: 12},
  quickCallBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: MidnightColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pledgeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: MidnightColors.surfaceLowest,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  pledgeText: {color: MidnightColors.textSecondary, fontSize: 11, fontWeight: '600'},
  msgList: {padding: 16, gap: 10, flexGrow: 1},
  emptyMsgs: {color: MidnightColors.textMuted, textAlign: 'center', marginTop: 40, fontSize: 13},
  bubble: {maxWidth: '78%', borderRadius: Radii.lg, paddingHorizontal: 14, paddingVertical: 10},
  bubbleMine: {alignSelf: 'flex-end', backgroundColor: MidnightColors.primary},
  bubbleTheirs: {
    alignSelf: 'flex-start',
    backgroundColor: MidnightColors.surface,
    borderWidth: 1,
    borderColor: MidnightColors.border,
  },
  bubbleText: {color: MidnightColors.textPrimary, fontSize: 14, lineHeight: 20},
  iceRow: {paddingHorizontal: 14, paddingBottom: 8, gap: 8},
  iceChip: {
    backgroundColor: MidnightColors.surfaceLight,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    borderRadius: Radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  iceText: {color: MidnightColors.textSecondary, fontSize: 12},
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    padding: 12,
    backgroundColor: MidnightColors.surface,
    borderTopWidth: 1,
    borderTopColor: MidnightColors.border,
  },
  composerInput: {
    flex: 1,
    minHeight: 44,
    maxHeight: 110,
    backgroundColor: MidnightColors.surfaceLight,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: MidnightColors.border,
    color: MidnightColors.textPrimary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: MidnightColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
