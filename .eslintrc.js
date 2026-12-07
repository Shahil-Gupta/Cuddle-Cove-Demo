module.exports = {
  root: true,
  extends: '@react-native',
  ignorePatterns: [
    'android/',
    'ios/',
    'our-little-world-web/',
    'music-server/',
    'coverage/',
    'dist/',
    'build/',
    '.bundle/',
    'scratch_apk/',
    'scratch_v120/',
    'node_modules/',
    'src/screens/GameScreen/games/OurLittleWorld/bundled3dHtml.ts',
  ],
  rules: {
    'react-hooks/exhaustive-deps': 'warn',
    'react-native/no-inline-styles': 'warn',
  },
  overrides: [
    {
      files: ['*.ts', '*.tsx'],
      rules: {
        '@typescript-eslint/no-unused-vars': [
          'warn',
          {
            argsIgnorePattern: '^_',
            varsIgnorePattern: '^_',
            caughtErrors: 'none',
            destructuredArrayIgnorePattern: '^_',
          },
        ],
      },
    },
    {
      files: ['jest.setup.js'],
      env: {
        jest: true,
      },
    },
  ],
};
