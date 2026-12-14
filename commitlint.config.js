export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'body-max-line-length': [0],
    'type-enum': [
      2,
      'always',
      [
        'feat',
        'fix',
        'design',
        'docs',
        'style',
        'refactor',
        'perf',
        'test',
        'chore',
        'assets',
        'ci',
        'build',
        'revert',
      ],
    ],
  },
}
