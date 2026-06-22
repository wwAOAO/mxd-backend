module.exports = {
    parser: '@typescript-eslint/parser',
    parserOptions: { project: 'tsconfig.json', tsconfigRootDir: __dirname, sourceType: 'module' },
    plugins: ['@typescript-eslint/eslint-plugin', 'prettier', 'unused-imports', 'import'],
    extends: [
        'plugin:@typescript-eslint/recommended',
        'plugin:prettier/recommended',
        'plugin:import/recommended',
        'plugin:import/typescript',
    ],
    root: true,
    env: { node: true, jest: true },
    ignorePatterns: ['.eslintrc.js', 'dist/*', 'node_modules/*', 'coverage/*'],
    rules: {
        '@typescript-eslint/interface-name-prefix': 0, // 关闭接口名称前缀规则（IUser -> User）
        '@typescript-eslint/explicit-function-return-type': 0, // 关闭函数显式返回类型要求（允许 TypeScript 自动推断返回类型）
        '@typescript-eslint/explicit-module-boundary-types': 0, // 关闭模块边界类型要求
        '@typescript-eslint/no-explicit-any': 0, // 关闭 any 类型使用限制（根据项目需求选择开启或关闭）
        'prefer-const': 'warn', // 要求使用 const 声明从不重新分配的变量
        'no-var': 'warn', // 禁止使用 var，推荐使用 let 或 const
        'no-console': 'warn', // 禁止使用 console（生产代码中推荐开启）
        'no-debugger': 'warn', // 禁止使用 debugger
        eqeqeq: ['error', 'always'], // 要求使用 === 和 !== 而不是 == 和 !=
        // 未使用变量检查规则，但允许以下划线开头的变量不被检查
        '@typescript-eslint/no-unused-vars': 'off',
        'unused-imports/no-unused-imports': 'error',
        'import/no-unresolved': 'off', //禁止解析路径
        // 配置 import 排序规则
        'import/order': [
            'error',
            {
                groups: [
                    'builtin', // Node.js 内置模块
                    'external', // 外部依赖 (node_modules)
                    'internal', // 内部模块
                    ['parent', 'sibling'], // 父级和同级目录
                    'index', // 当前目录的 index 文件
                    'object', // 对象导入（如：import { something } from './file'）
                ],
                pathGroups: [
                    // 将相对路径的父级导入放在前面
                    {
                        pattern: '../**',
                        group: 'parent',
                        position: 'before',
                    },
                    // 将相对路径的同级导入放在后面
                    {
                        pattern: './**',
                        group: 'sibling',
                        position: 'after',
                    },
                ],
                'newlines-between': 'always', // 组之间用空行分隔
                alphabetize: {
                    order: 'asc', // 升序排列
                    caseInsensitive: true, // 不区分大小写
                    orderImportKind: 'asc', // 按导入类型排序
                },
                distinctGroup: false, // 不强制区分不同的导入组
            },
        ],
        'prettier/prettier': 'error', // 将 Prettier 规则作为 ESLint 错误报告
    },
};
