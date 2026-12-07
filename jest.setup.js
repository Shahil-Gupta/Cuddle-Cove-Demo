/* eslint-env jest */

jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(() => Promise.resolve()),
  getItem: jest.fn(() => Promise.resolve(null)),
  removeItem: jest.fn(() => Promise.resolve()),
  clear: jest.fn(() => Promise.resolve()),
}));

jest.mock('@react-native-firebase/app', () => ({
  messaging: jest.fn(),
  initializeApp: jest.fn(),
}));

jest.mock('@react-native-firebase/firestore', () => {
  const settingsFn = jest.fn();
  const firestoreFn = () => ({
    settings: settingsFn,
    collection: jest.fn().mockReturnThis(),
    doc: jest.fn().mockReturnThis(),
  });
  firestoreFn.settings = settingsFn;
  firestoreFn.CACHE_SIZE_UNLIMITED = -1;
  return {
    __esModule: true,
    default: firestoreFn,
    getFirestore: jest.fn(() => ({
      collection: jest.fn().mockReturnThis(),
      doc: jest.fn().mockReturnThis(),
    })),
    doc: jest.fn(),
    setDoc: jest.fn(),
    getDoc: jest.fn(),
    serverTimestamp: jest.fn(),
    collection: jest.fn(),
    query: jest.fn(),
    where: jest.fn(),
    getDocs: jest.fn(),
    onSnapshot: jest.fn(),
    addDoc: jest.fn(),
    updateDoc: jest.fn(),
    orderBy: jest.fn(),
  };
});

jest.mock('@react-native-firebase/storage', () => {
  const storageFn = () => ({
    ref: jest.fn(() => ({
      putFile: jest.fn(() => Promise.resolve()),
      getDownloadURL: jest.fn(() => Promise.resolve('https://example.com/file.mp3')),
    })),
  });
  return {
    __esModule: true,
    default: storageFn,
  };
});

jest.mock('@react-native-documents/picker', () => ({
  pick: jest.fn(() => Promise.resolve([])),
  types: {},
  isCancel: jest.fn(() => false),
}));

jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(() => Promise.resolve({ didCancel: true })),
  launchCamera: jest.fn(() => Promise.resolve({ didCancel: true })),
}));

jest.mock('react-native-fs', () => ({
  mkdir: jest.fn(() => Promise.resolve()),
  moveFile: jest.fn(() => Promise.resolve()),
  copyFile: jest.fn(() => Promise.resolve()),
  unlink: jest.fn(() => Promise.resolve()),
  exists: jest.fn(() => Promise.resolve(true)),
  readDir: jest.fn(() => Promise.resolve([])),
  stat: jest.fn(() => Promise.resolve({ size: 100 })),
  readFile: jest.fn(() => Promise.resolve('')),
  writeFile: jest.fn(() => Promise.resolve()),
  MainBundlePath: '',
  CachesDirectoryPath: '',
  DocumentDirectoryPath: '',
  ExternalDirectoryPath: '',
  TemporaryDirectoryPath: '',
}));

jest.mock('react-native-audio-recorder-player', () => {
  return jest.fn().mockImplementation(() => ({
    startRecorder: jest.fn(),
    stopRecorder: jest.fn(),
    startPlayer: jest.fn(),
    stopPlayer: jest.fn(),
    addRecordBackListener: jest.fn(),
    addPlayBackListener: jest.fn(),
    removeRecordBackListener: jest.fn(),
    removePlayBackListener: jest.fn(),
  }));
});

jest.mock('react-native-youtube-iframe', () => 'YoutubePlayer');
jest.mock('react-native-track-player', () => ({
  __esModule: true,
  default: {
    setupPlayer: jest.fn(() => Promise.resolve()),
    updateOptions: jest.fn(() => Promise.resolve()),
    registerPlaybackService: jest.fn(),
    addEventListener: jest.fn(() => ({ remove: jest.fn() })),
    setQueue: jest.fn(() => Promise.resolve()),
    add: jest.fn(() => Promise.resolve()),
    reset: jest.fn(() => Promise.resolve()),
    play: jest.fn(() => Promise.resolve()),
    pause: jest.fn(() => Promise.resolve()),
    stop: jest.fn(() => Promise.resolve()),
    skip: jest.fn(() => Promise.resolve()),
    skipToNext: jest.fn(() => Promise.resolve()),
    skipToPrevious: jest.fn(() => Promise.resolve()),
    seekTo: jest.fn(() => Promise.resolve()),
    getPlaybackState: jest.fn(() => Promise.resolve({ state: 'none' })),
    getActiveTrackIndex: jest.fn(() => Promise.resolve(0)),
    getQueue: jest.fn(() => Promise.resolve([])),
  },
  Capability: {
    Play: 0,
    Pause: 1,
    Stop: 2,
    SeekTo: 3,
    SkipToNext: 4,
    SkipToPrevious: 5,
  },
  AppKilledPlaybackBehavior: {
    ContinuePlayback: 'continue-playback',
    PausePlayback: 'pause-playback',
    StopPlaybackAndRemoveNotification: 'stop-playback-and-remove-notification',
  },
  Event: {
    PlaybackState: 'playback-state',
    PlaybackActiveTrackChanged: 'playback-active-track-changed',
    PlaybackError: 'playback-error',
    RemotePlay: 'remote-play',
    RemotePause: 'remote-pause',
    RemoteNext: 'remote-next',
    RemotePrevious: 'remote-previous',
    RemoteStop: 'remote-stop',
    RemoteSeek: 'remote-seek',
    RemoteDuck: 'remote-duck',
  },
  State: {
    None: 'none',
    Ready: 'ready',
    Playing: 'playing',
    Paused: 'paused',
    Stopped: 'stopped',
    Loading: 'loading',
    Buffering: 'buffering',
    Ended: 'ended',
    Error: 'error',
  },
}));
jest.mock('react-native-linear-gradient', () => 'LinearGradient');
jest.mock('react-native-webview', () => 'WebView');
jest.mock('react-native-android-widget', () => ({
  requestWidgetUpdate: jest.fn(),
}));

jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    Swipeable: React.forwardRef((props, ref) => React.createElement(View, props, props.children)),
    DrawerLayout: View,
    State: {},
    ScrollView: View,
    Slider: View,
    Switch: View,
    TextInput: View,
    ToolbarAndroid: View,
    ViewPagerAndroid: View,
    DrawerLayoutAndroid: View,
    WebView: View,
    NativeViewGestureHandler: View,
    TapGestureHandler: View,
    FlingGestureHandler: View,
    ForceTouchGestureHandler: View,
    LongPressGestureHandler: View,
    PanGestureHandler: View,
    PinchGestureHandler: View,
    RotationGestureHandler: View,
    RawButton: View,
    BaseButton: View,
    RectButton: View,
    BorderlessButton: View,
    FlatList: View,
    gestureHandlerRootHOC: jest.fn(),
    Directions: {},
  };
});

