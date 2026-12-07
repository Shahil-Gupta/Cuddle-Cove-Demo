module.exports = {
  preset: 'react-native',
  setupFiles: ['./jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-native-masked-view|@react-navigation|@react-native-community|@react-native-firebase|@react-native-async-storage|@react-native-documents|react-native-image-picker|react-native-fs)/)',
  ],
};
