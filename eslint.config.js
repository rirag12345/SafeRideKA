import eslint from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier/flat';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/** Forbids imports across the frontend/backend boundary; `shared` stays runtime-agnostic. */
function restrictImports(...patterns) {
	return {
		'no-restricted-imports': [
			'error',
			{
				patterns: patterns.map(([group, message]) => ({ group: [group], message })),
			},
		],
	};
}

const noBackend = ['**/backend/**', 'Das Frontend darf nicht direkt auf Backend-Code zugreifen.'];
const noFrontend = ['**/frontend/**', 'Das Backend darf nicht auf Frontend-Code zugreifen.'];

export default tseslint.config(
	{
		ignores: ['dist/**', 'node_modules/**', 'data/**', 'backend/resources/**', '.idea/**'],
	},
	{
		files: ['**/*.{ts,tsx}'],
		extends: [eslint.configs.recommended, ...tseslint.configs.recommended],
		languageOptions: { ecmaVersion: 2025 },
		rules: {
			'@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
		},
	},
	{
		files: ['frontend/src/**/*.{ts,tsx}'],
		languageOptions: { globals: globals.browser },
		plugins: {
			'react-hooks': reactHooks,
			'react-refresh': reactRefresh,
		},
		rules: {
			...reactHooks.configs.recommended.rules,
			...reactRefresh.configs.vite.rules,
			...restrictImports(noBackend, ['node:*', 'Node-Module sind im Browser nicht verfügbar.']),
		},
	},
	{
		files: ['backend/**/*.ts'],
		languageOptions: { globals: globals.node },
		rules: restrictImports(noFrontend),
	},
	{
		files: ['shared/src/**/*.ts'],
		rules: restrictImports(
			noBackend,
			noFrontend,
			['node:*', 'Shared-Code muss in Browser und Node laufen.'],
			['react', 'Shared-Code darf keine UI-Abhängigkeiten haben.'],
			['leaflet', 'Shared-Code darf keine UI-Abhängigkeiten haben.'],
			['express', 'Shared-Code darf keine Server-Abhängigkeiten haben.'],
			['better-sqlite3', 'Shared-Code darf keine Server-Abhängigkeiten haben.'],
		),
	},
	{
		files: ['frontend/tests/**/*.ts', 'shared/tests/**/*.ts', 'vite.config.ts'],
		languageOptions: { globals: { ...globals.node, ...globals.browser } },
	},
	{
		files: ['frontend/tests/**/*.ts'],
		rules: restrictImports(noBackend),
	},
	{
		files: ['eslint.config.js', 'prettier.config.js'],
		extends: [eslint.configs.recommended],
		languageOptions: { globals: globals.node },
	},
	eslintConfigPrettier,
);
