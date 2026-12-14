import {PermissionsAndroid, Platform} from 'react-native';
import {
  ChannelProfileType,
  ClientRoleType,
  createAgoraRtcEngine,
  IRtcEngine,
  IRtcEngineEventHandler,
} from 'react-native-agora';
import {IS_PROD} from '../config/env';
import {AudioChannelState} from '../types';

export interface AgoraCallbacks {
  onJoined?: () => void;
  onRemoteJoined?: () => void;
  onRemoteLeft?: () => void;
  onError?: (msg: string) => void;
}

class AgoraAudioServiceImpl {
  private engine: IRtcEngine | null = null;
  private handler: IRtcEngineEventHandler | null = null;
  private state: AudioChannelState = {
    isSandbox: false,
    isJoined: false,
    channelName: '',
    isMuted: false,
    isSpeakerOn: false,
  };

  getState(): AudioChannelState {
    return {...this.state};
  }

  async ensureMicPermission(): Promise<boolean> {
    if (Platform.OS !== 'android') {
      return true;
    }
    const perms = [PermissionsAndroid.PERMISSIONS.RECORD_AUDIO];
    if (typeof Platform.Version === 'number' && Platform.Version >= 31) {
      perms.push(PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT);
    }
    const granted = await PermissionsAndroid.requestMultiple(perms);
    return (
      granted[PermissionsAndroid.PERMISSIONS.RECORD_AUDIO] ===
      PermissionsAndroid.RESULTS.GRANTED
    );
  }

  async joinChannel(
    appId: string,
    token: string,
    channelName: string,
    callbacks: AgoraCallbacks = {},
  ): Promise<AudioChannelState> {
    await this.leaveChannel();

    const isSandbox =
      !IS_PROD &&
      (!appId ||
        appId.startsWith('dev-') ||
        appId.startsWith('mock') ||
        !token ||
        token.startsWith('mock-'));

    if (isSandbox) {
      this.state = {
        isSandbox: true,
        isJoined: true,
        channelName,
        isMuted: false,
        isSpeakerOn: false,
      };
      callbacks.onJoined?.();
      return this.getState();
    }

    const micOk = await this.ensureMicPermission();
    if (!micOk) {
      callbacks.onError?.('Microphone permission is required for voice calls.');
      return this.getState();
    }

    const engine = createAgoraRtcEngine();
    engine.initialize({
      appId,
      channelProfile: ChannelProfileType.ChannelProfileCommunication,
    });
    engine.enableAudio();
    engine.setEnableSpeakerphone(false);

    const handler: IRtcEngineEventHandler = {
      onJoinChannelSuccess: () => {
        this.state = {...this.state, isJoined: true};
        callbacks.onJoined?.();
      },
      onUserJoined: () => {
        callbacks.onRemoteJoined?.();
      },
      onUserOffline: () => {
        callbacks.onRemoteLeft?.();
      },
      onError: (_err, msg) => {
        callbacks.onError?.(msg || 'Voice engine error');
      },
    };
    engine.registerEventHandler(handler);
    engine.joinChannel(token, channelName, 0, {
      clientRoleType: ClientRoleType.ClientRoleBroadcaster,
      publishMicrophoneTrack: true,
      publishCameraTrack: false,
      autoSubscribeAudio: true,
      autoSubscribeVideo: false,
    });

    this.engine = engine;
    this.handler = handler;
    this.state = {
      isSandbox: false,
      isJoined: false,
      channelName,
      isMuted: false,
      isSpeakerOn: false,
    };
    return this.getState();
  }

  setMuted(muted: boolean): AudioChannelState {
    this.state = {...this.state, isMuted: muted};
    if (this.engine && !this.state.isSandbox) {
      this.engine.muteLocalAudioStream(muted);
    }
    return this.getState();
  }

  setSpeaker(speakerOn: boolean): AudioChannelState {
    this.state = {...this.state, isSpeakerOn: speakerOn};
    if (this.engine && !this.state.isSandbox) {
      this.engine.setEnableSpeakerphone(speakerOn);
    }
    return this.getState();
  }

  async leaveChannel(): Promise<void> {
    if (this.engine) {
      try {
        if (this.handler) {
          this.engine.unregisterEventHandler(this.handler);
        }
        this.engine.leaveChannel();
        this.engine.release();
      } catch {
        // Ignore cleanup errors
      }
    }
    this.engine = null;
    this.handler = null;
    this.state = {
      isSandbox: false,
      isJoined: false,
      channelName: '',
      isMuted: false,
      isSpeakerOn: false,
    };
  }
}

export const AgoraAudioService = new AgoraAudioServiceImpl();
