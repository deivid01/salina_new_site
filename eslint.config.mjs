import nextVitals from 'eslint-config-next/core-web-vitals';

const config = [
  { ignores: ['public/pdfjs/**', 'tmp/**', 'test-results/**', 'playwright-report/**', '.data/**'] },
  ...nextVitals,
  {
    rules: {
      '@next/next/no-img-element': 'off',
    },
  },
];

export default config;
