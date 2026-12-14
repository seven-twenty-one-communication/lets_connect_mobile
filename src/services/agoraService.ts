/**
 * Cross-Platform Audio Adapter (Android & iOS)
 *
 * - In MVP / Sandbox mode (when the backend issues a `MOCK_AGORA_*` token), this adapter
 *   runs a zero-dependency simulated audio channel so the app works end-to-end without
 *   an Agora App ID or Certificate.
 * - When production Agora credentials are configured on the backend (`007...` AccessToken2),
 *   it automatically delegates to `react-native-agora`.
 */

export interface AudioChannelState {
  isSandbox: boolean;
  isJoined: boolean;
  channelName: string;
  isMuted: boolean;
  isSpeakerOn: boolean;
}

interface AgoraRtcEngineLike {
  initialize: (config: {appId: string}) => void;
  enableAudio: () => void;
  setEnableSpeakerphone: (enabled: boolean) => void;
  muteLocalAudioStream: (muted: boolean) => void;
  joinChannel: (token: string, channelId: string, uid: number, options: object) => void;
  leaveChannel: () => void;
  release: () => void;
}

class AgoraAudioAdapter {
  private engine: AgoraRtcEngineLike | null = null;
  private state: AudioChannelState = {
    isSandbox: true,
    isJoined: false,
    channelName: '',
    isMuted: false,
    isSpeakerOn: true,
  };

  async joinChannel(
    appId: string,
    token: string,
    channelName: string,
  ): Promise<AudioChannelState> {
    const isSandbox =
      !appId ||
      appId.startsWith('dev-mock') ||
      appId.startsWith('sandbox-mock') ||
      token.startsWith('MOCK_AGORA_');

    this.state = {
      isSandbox,
      isJoined: true,
      channelName,
      isMuted: false,
      isSpeakerOn: true,
    };

    if (isSandbox) {
      return {...this.state};
    }

    try {
      // Lazy-load native Agora SDK only when real credentials are active
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const agoraModule = require('react-native-agora');
      const createEngine = agoraModule?.createAgoraRtcEngine;
      if (typeof createEngine === 'function') {
        const engine: AgoraRtcEngineLike = createEngine();
        engine.initialize({appId});
        engine.enableAudio();
        engine.setEnableSpeakerphone(true);
        engine.joinChannel(token, channelName, 0, {});
        this.engine = engine;
      }
    } catch {
      // Gracefully fall back to sandbox state if native Agora binary isn't linked yet
      this.state.isSandbox = true;
    }

    return {...this.state};
  }

  setMuted(muted: boolean): void {
    this.state.isMuted = muted;
    if (!this.state.isSandbox && this.engine) {
      this.engine.muteLocalAudioStream(muted);
    }
  }

  setSpeakerEnabled(enabled: boolean): void {
    this.state.isSpeakerOn = enabled;
    if (!this.state.isSandbox && this.engine) {
      this.engine.setEnableSpeakerphone(enabled);
    }
  }

  leaveChannel(): void {
    if (this.engine) {
      try {
        this.engine.leaveChannel();
        this.engine.release();
      } catch {
        // Ignore teardown errors on already-closed sessions
      }
      this.engine = null;
    }
    this.state = {
      isSandbox: true,
      isJoined: false,
      channelName: '',
      isMuted: false,
      isSpeakerOn: true,
    };
  }
}

export const agoraAudioService = new AgoraAudioAdapter();
