import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  type ChatMessageDto,
  type DiscoverHost,
  extractApiError,
  getChatMessages,
  sendChatMessage,
} from '../api/client';
import {Colors, Fonts, Radii} from '../theme/colors';
import {useResponsive} from '../theme/responsive';

interface ChatsListProps {
  hosts: DiscoverHost[];
  onOpenChat: (host: DiscoverHost) => void;
  selectedHostId?: string | null;
  compactPane?: boolean;
}

export function ChatsListScreen({
  hosts,
  onOpenChat,
  selectedHostId = null,
  compactPane = false,
}: ChatsListProps): React.JSX.Element {
  const responsive = useResponsive();
  const initials = (name: string) =>
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(p => p[0]?.toUpperCase() ?? '')
      .join('') || 'LC';

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.listContent,
        {
          paddingHorizontal: compactPane ? 14 : responsive.horizontalPadding,
          paddingVertical: compactPane ? 16 : 20,
        },
      ]}
      showsVerticalScrollIndicator={false}>
      <View
        style={[
          styles.listContainer,
          !compactPane && styles.standaloneListContainer,
        ]}>
        <Text
          style={[
            styles.screenTitle,
            responsive.isSmallPhone && styles.screenTitleSmall,
          ]}>
          Anonymous Chats
        </Text>
        <Text style={styles.screenSubtitle}>
          Break the ice via text before starting a 1-on-1 voice call.
        </Text>

        {hosts.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No conversations yet</Text>
            <Text style={styles.emptyText}>
              Pick a companion from Discover to start chatting anonymously.
            </Text>
          </View>
        ) : (
          hosts.map(host => {
            const isSelected = selectedHostId === host.userId;
            return (
              <TouchableOpacity
                key={host.userId}
                testID={`chat_thread_${host.userId}`}
                style={[
                  styles.threadCard,
                  responsive.isSmallPhone && styles.threadCardCompact,
                  isSelected && styles.threadCardSelected,
                ]}
                activeOpacity={0.85}
                onPress={() => onOpenChat(host)}>
                <View
                  style={[
                    styles.avatarWrap,
                    responsive.isSmallPhone && styles.avatarWrapSmall,
                  ]}>
                  <Text style={styles.avatarText}>
                    {initials(host.nickname)}
                  </Text>
                  <View
                    style={[
                      styles.onlineDot,
                      {
                        backgroundColor: host.isOnline
                          ? Colors.online
                          : Colors.offline,
                      },
                    ]}
                  />
                </View>
                <View style={styles.threadBody}>
                  <View style={styles.threadHeader}>
                    <Text style={styles.threadName} numberOfLines={1}>
                      {host.nickname}
                    </Text>
                    <Text style={styles.threadHint}>Say hi</Text>
                  </View>
                  <Text style={styles.threadPreview} numberOfLines={1}>
                    {host.bio || 'Tap to start an anonymous conversation'}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

interface ChatDetailProps {
  currentUserId: string;
  host: DiscoverHost;
  onBack: () => void;
  onCallHost: (host: DiscoverHost) => void;
  showBackButton?: boolean;
}

const ICEBREAKERS = [
  "Hey! How's your evening going?",
  'Any good music or movie recs?',
  'Up for a quick voice chat?',
];

export function ChatDetailScreen({
  currentUserId,
  host,
  onBack,
  onCallHost,
  showBackButton = true,
}: ChatDetailProps): React.JSX.Element {
  const responsive = useResponsive();
  const [messages, setMessages] = useState<ChatMessageDto[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);

  const isCallAvailable = host.isOnline && !host.isOnCall;

  // Adaptive bubble width prevents ultra-wide lines on tablets and cramping on small phones
  const availableChatWidth = showBackButton
    ? Math.min(responsive.width, 860)
    : Math.max(320, Math.min(responsive.width - 420, 860));
  const bubbleMaxWidth = Math.max(
    200,
    Math.min(Math.round(availableChatWidth * 0.78), 480),
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    getChatMessages(currentUserId, host.userId)
      .then(data => {
        if (active) {
          setMessages(data);
        }
      })
      .catch(err => {
        if (active) {
          setError(extractApiError(err, 'Unable to load conversation'));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [currentUserId, host.userId]);

  const handleSend = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) {
      return;
    }
    setSending(true);
    setError(null);
    setDraft('');
    try {
      const created = await sendChatMessage(currentUserId, host.userId, trimmed);
      setMessages(prev => [...prev, created]);
    } catch (err) {
      setError(extractApiError(err, 'Unable to send message'));
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Top Bar */}
      <View
        style={[
          styles.chatTopBar,
          {paddingHorizontal: responsive.isSmallPhone ? 10 : 16},
        ]}>
        <View style={styles.chatTopBarInner}>
          {showBackButton ? (
            <TouchableOpacity
              testID="chat_back_button"
              style={styles.iconCircle}
              onPress={onBack}>
              <Text style={styles.iconText}>←</Text>
            </TouchableOpacity>
          ) : null}
          <View style={styles.chatHeaderInfo}>
            <Text style={styles.threadName} numberOfLines={1}>
              {host.nickname}
            </Text>
            <Text style={styles.chatStatusText} numberOfLines={1}>
              {host.isOnCall
                ? '● On another call'
                : host.isOnline
                  ? `● Online · ${host.pricePerMinuteCoins} coins/min`
                  : 'Offline'}
            </Text>
          </View>
          <TouchableOpacity
            testID="chat_quick_call_button"
            style={[
              styles.quickCallBtn,
              !isCallAvailable && styles.quickCallBtnDisabled,
            ]}
            disabled={!isCallAvailable}
            onPress={() => onCallHost(host)}>
            <Text style={styles.quickCallIcon}>📞</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Anonymity Pledge */}
      <View
        style={[
          styles.pledgeBar,
          {paddingHorizontal: responsive.isSmallPhone ? 12 : 16},
        ]}>
        <Text style={styles.pledgeText}>
          🔒 Stay anonymous — never share personal phone numbers or UPI PINs.
        </Text>
      </View>

      {/* Messages */}
      <ScrollView
        ref={scrollRef}
        style={styles.flex}
        contentContainerStyle={[
          styles.messagesContainer,
          {paddingHorizontal: responsive.isSmallPhone ? 12 : 18},
        ]}
        onContentSizeChange={() =>
          scrollRef.current?.scrollToEnd({animated: true})
        }>
        <View style={styles.chatColumn}>
          {loading ? (
            <ActivityIndicator color={Colors.secondary} style={styles.loader} />
          ) : messages.length === 0 ? (
            <Text style={styles.emptyChatHint}>
              Send an icebreaker below to start chatting with {host.nickname}.
            </Text>
          ) : (
            messages.map(msg => {
              const isMine = msg.senderId === currentUserId;
              return (
                <View
                  key={msg.id}
                  style={[
                    styles.bubbleWrap,
                    isMine ? styles.bubbleWrapRight : styles.bubbleWrapLeft,
                  ]}>
                  <View
                    style={[
                      styles.bubble,
                      {maxWidth: bubbleMaxWidth},
                      isMine ? styles.bubbleMine : styles.bubbleTheirs,
                    ]}>
                    <Text style={styles.bubbleText}>{msg.messageText}</Text>
                  </View>
                </View>
              );
            })
          )}
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </View>
      </ScrollView>

      {/* Icebreaker Pills */}
      <View style={styles.icebreakerWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.icebreakerScroll}
          contentContainerStyle={[
            styles.icebreakerRow,
            {paddingHorizontal: responsive.isSmallPhone ? 12 : 16},
          ]}>
          {ICEBREAKERS.map(item => (
            <TouchableOpacity
              key={item}
              style={styles.icebreakerChip}
              onPress={() => handleSend(item)}>
              <Text style={styles.icebreakerText}>{item}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Composer */}
      <View
        style={[
          styles.composerBar,
          {paddingHorizontal: responsive.isSmallPhone ? 10 : 14},
        ]}>
        <View style={styles.composerInner}>
          <TextInput
            testID="chat_message_input"
            style={styles.composerInput}
            value={draft}
            onChangeText={setDraft}
            placeholder="Type a friendly message..."
            placeholderTextColor={Colors.textMuted}
            multiline
            maxLength={500}
            returnKeyType="send"
            blurOnSubmit={false}
            onSubmitEditing={() => handleSend(draft)}
          />
          <TouchableOpacity
            testID="chat_send_button"
            style={[styles.sendCircle, sending && styles.quickCallBtnDisabled]}
            disabled={sending}
            onPress={() => handleSend(draft)}>
            <Text style={styles.sendArrow}>➤</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  flex: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
  },
  listContainer: {
    width: '100%',
    gap: 12,
  },
  standaloneListContainer: {
    maxWidth: 760,
    alignSelf: 'center',
  },
  screenTitle: {
    color: Colors.textPrimary,
    fontSize: 24,
    fontWeight: '800',
    fontFamily: Fonts.display,
  },
  screenTitleSmall: {
    fontSize: 21,
  },
  screenSubtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 6,
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: Radii.xl,
    padding: 24,
    alignItems: 'center',
  },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  threadCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: Radii.lg,
    padding: 14,
    gap: 14,
    minHeight: 72,
  },
  threadCardCompact: {
    padding: 12,
    gap: 10,
  },
  threadCardSelected: {
    backgroundColor: Colors.surfaceLight,
    borderColor: Colors.secondary,
    borderWidth: 1.5,
  },
  avatarWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.surfaceLight,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarWrapSmall: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  avatarText: {
    color: Colors.textPrimary,
    fontWeight: '800',
    fontSize: 16,
    fontFamily: Fonts.display,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 13,
    height: 13,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  threadBody: {
    flex: 1,
    minWidth: 0,
  },
  threadHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  threadName: {
    flexShrink: 1,
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Fonts.display,
  },
  threadHint: {
    flexShrink: 0,
    color: Colors.secondary,
    fontSize: 11,
    fontWeight: '600',
  },
  threadPreview: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  chatTopBar: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingVertical: 10,
  },
  chatTopBarInner: {
    width: '100%',
    maxWidth: 860,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surfaceLight,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  iconText: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  chatHeaderInfo: {
    flex: 1,
    minWidth: 0,
  },
  chatStatusText: {
    color: Colors.secondary,
    fontSize: 12,
    marginTop: 2,
  },
  quickCallBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  quickCallBtnDisabled: {
    opacity: 0.45,
  },
  quickCallIcon: {
    fontSize: 18,
  },
  pledgeBar: {
    backgroundColor: Colors.surfaceLight,
    paddingVertical: 8,
    alignItems: 'center',
  },
  pledgeText: {
    width: '100%',
    maxWidth: 860,
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  messagesContainer: {
    paddingVertical: 16,
    flexGrow: 1,
  },
  chatColumn: {
    width: '100%',
    maxWidth: 860,
    alignSelf: 'center',
    gap: 10,
  },
  loader: {
    marginTop: 24,
  },
  emptyChatHint: {
    color: Colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 24,
    lineHeight: 20,
    paddingHorizontal: 16,
  },
  bubbleWrap: {
    width: '100%',
    flexDirection: 'row',
  },
  bubbleWrapRight: {
    justifyContent: 'flex-end',
  },
  bubbleWrapLeft: {
    justifyContent: 'flex-start',
  },
  bubble: {
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleMine: {
    backgroundColor: Colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleTheirs: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderBottomLeftRadius: 4,
  },
  bubbleText: {
    color: Colors.textPrimary,
    fontSize: 14,
    lineHeight: 20,
  },
  errorText: {
    color: Colors.error,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
  icebreakerWrap: {
    width: '100%',
    maxWidth: 860,
    alignSelf: 'center',
  },
  icebreakerScroll: {
    maxHeight: 48,
  },
  icebreakerRow: {
    paddingVertical: 6,
    gap: 8,
    alignItems: 'center',
  },
  icebreakerChip: {
    backgroundColor: Colors.surfaceLight,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: 13,
    paddingVertical: 8,
    minHeight: 34,
    justifyContent: 'center',
  },
  icebreakerText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  composerBar: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingVertical: 10,
  },
  composerInner: {
    width: '100%',
    maxWidth: 860,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  composerInput: {
    flex: 1,
    minHeight: 44,
    maxHeight: 112,
    borderRadius: 22,
    backgroundColor: Colors.surfaceLight,
    borderWidth: 1,
    borderColor: Colors.border,
    color: Colors.textPrimary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    textAlignVertical: 'center',
  },
  sendCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  sendArrow: {
    color: Colors.onPrimary,
    fontSize: 17,
    fontWeight: '700',
  },
});
