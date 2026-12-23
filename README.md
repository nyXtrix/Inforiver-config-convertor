# Inforiver Config Converter

Converts Inforiver Analytics+ visual configurations into readable Markdown briefs that can be used to recreate the visual in Plan. The conversion is done by a large language model (LLM) guided by a Markdown skill file.

Built with Next.js 16 (App Router), React 19, TypeScript, and Fluent UI v9.

> **Public deployment:** The app has no sign-in or rate limiting. When `DEFAULT_MODEL_KEY` is set on a hosted deployment, anyone who can open the app can use that key through the Default provider. Use a free model or a key with a spending limit.

## Features

- **Input:** paste a visual config, browse for a file, or drag and drop a `.json` or `.pbix` file.
- **PBIX import:** finds every Inforiver Analytics+ visual across all report pages and groups the briefs by page. The PBIX must use the enhanced report format (PBIR).
- **Multiple visuals:** a JSON array of visual configs is converted one visual at a time, with progress shown.
- **Output:** Markdown preview with copy and download.
- **LLM providers:** Default (server-configured), OpenAI, Azure OpenAI, Hugging Face, and Custom (OpenAI-compatible or Anthropic Messages API).
- **Quick start guide:** a step-by-step tour of the interface.
- **Themes:** Light (default), Dark, and System.

## Requirements

- Node.js 20.19 or later
- Yarn 4 (version pinned in `package.json`, enabled through Corepack)

## Getting started

```sh
corepack enable
yarn install
```

Create a `.env` file in the project root (see [Configuration](#configuration)), then start the development server:

```sh
yarn dev
```

Open <http://localhost:5178>.

## Configuration

Settings are read from `.env` in the project root. The file is listed in `.gitignore`; never commit it. Restart the server after changing it.

| Variable | Required | Description |
| --- | --- | --- |
| `DEFAULT_MODEL_KEY` | For the Default provider | OpenRouter API key used by the Default provider. |
| `DEFAULT_MODEL_ID` | For the Default provider | OpenRouter model ID used by the Default provider, for example `openai/gpt-4o-mini`. |
| `LLM_ALLOWED_PROVIDER_ORIGINS` | For Azure OpenAI and Custom | Comma-separated list of exact origins the server may call, for example `https://my-resource.openai.azure.com,http://127.0.0.1:11434`. Include the scheme and any non-default port, without a path or trailing slash. |
| `APP_ALLOWED_HOSTS` | For custom domains | Comma-separated hosts the app is served from, for example `converter.example.com`. Not needed for `localhost` or `*.vercel.app` domains. |

Example:

```sh
DEFAULT_MODEL_KEY=<your-openrouter-key>
DEFAULT_MODEL_ID=<openrouter-model-id>
LLM_ALLOWED_PROVIDER_ORIGINS=https://my-resource.openai.azure.com
```

Do not prefix these variables with `NEXT_PUBLIC_`; that would include them in the browser bundle.

## Scripts

| Command | Description |
| --- | --- |
| `yarn dev` | Starts the development server on `127.0.0.1:5178`. |
| `yarn typecheck` | Runs the TypeScript compiler without emitting files. |
| `yarn build` | Type-checks and creates the optimized production build in `.next/`. |
| `yarn start` | Serves the production build on `127.0.0.1:5178`. Run `yarn build` first. |

All scripts use the webpack builder (`--webpack`), which the Markdown skill loader requires.

## Running a production build

```sh
yarn install --immutable
yarn build
yarn start
```

Stop any other process using port 5178 before starting. The production server binds to `127.0.0.1`.

## Deploying to Vercel

1. Import the GitHub repository in Vercel. The Next.js preset and default build settings work as is.
2. In **Project Settings → Environment Variables**, add the variables from [Configuration](#configuration). The `.env` file is not committed, so it is not used on Vercel.
3. Keep **Automatically expose System Environment Variables** turned on. The API uses `VERCEL_URL`, `VERCEL_BRANCH_URL`, and `VERCEL_PROJECT_PRODUCTION_URL` to accept requests from the deployment's own domains.
4. If you add a custom domain, list it in `APP_ALLOWED_HOSTS`.
5. Redeploy after changing environment variables.

Custom providers on `localhost` cannot be reached from Vercel. Long conversions are limited by the function duration of your Vercel plan.

## LLM providers

Every provider is called through the same server route, `POST /api/model`. The browser never calls a provider directly.

| Provider | Settings | Notes |
| --- | --- | --- |
| Default | None in the UI | Key and model come from `.env`. The browser sends only the provider name. |
| OpenAI | API key, model | Uses the Chat Completions API. |
| Azure OpenAI | Endpoint, deployment, API version, API key | The endpoint origin must be listed in `LLM_ALLOWED_PROVIDER_ORIGINS`. |
| Hugging Face | API key, model | Model IDs can be searched from Settings or entered manually. |
| Custom | Base URL, protocol, model, API key | OpenAI-compatible or Anthropic Messages API. The origin must be listed in `LLM_ALLOWED_PROVIDER_ORIGINS`. Local endpoints must be reachable from the Next.js server. |

**Test connection** in Settings sends a short fixed prompt, not your config. The provider may charge for this request.

Provider requests time out after 180 seconds.

## Security and data handling

- **Default provider key:** stays on the server and is never sent to the browser.
- **Other provider keys:** sent to the local server with each request, used for that provider call only, and not logged or stored by the server.
- **Remember key:** when turned on, stores the full LLM settings, including the key, in the browser's `localStorage`, where any script on the page can read it. Leave it off on shared devices. Turning it off and saving removes the stored settings.
- **Request checks:** the server route accepts only same-origin requests from `localhost`, the Vercel deployment domains, or `APP_ALLOWED_HOSTS`, with a JSON body of 4 MiB or less. These checks block other websites from calling the API from a browser, but they do not stop direct HTTP clients. There is no sign-in or rate limiting.
- **Outbound URLs:** Azure OpenAI and Custom URLs are checked against `LLM_ALLOWED_PROVIDER_ORIGINS`, and provider redirects are not followed.
- **Data sent to the LLM:** the visual config is sent to the selected provider. Review your organization's data policy before converting sensitive reports.

## Customizing the conversion

The LLM instructions live in `src/skills/config-to-markdown/SKILL.md`. Any `.md` file in its `references/` folder is loaded along with the skill. Rebuild after changing these files.

The config is validated and minified before conversion, but its values are not changed.

## Troubleshooting

| Message | Fix |
| --- | --- |
| The default provider is unavailable | Set `DEFAULT_MODEL_KEY` and `DEFAULT_MODEL_ID` in `.env`, check that the key is valid, and restart the server. |
| The provider origin is not approved | Add the provider's origin to `LLM_ALLOWED_PROVIDER_ORIGINS` and restart the server. |
| This PBIX uses the legacy report format | In Power BI Desktop, turn on the enhanced report format (PBIR), save the file, and try again. |
| Port 5178 is already in use | Stop the other process, or change the port in the `package.json` scripts. |

## Project structure

```text
src/
├── app/                      Next.js layout, page, and the /api/model route
├── server/                   Server-only helpers: request validation and Default model config
├── App.tsx                   Browser-only converter UI
├── components/
│   ├── layout/               App shell and header
│   └── shared/               Workspace panel shared by the editor and preview
├── features/
│   ├── config-converter/     Converter screen, JSON editor, Markdown preview
│   ├── onboarding/           Quick start guide
│   └── settings/             Provider settings and connection test
├── services/
│   ├── config/               JSON validation, minification, and brief merging
│   ├── llm/                  Provider definitions and the browser API client
│   └── pbix/                 PBIX visual extraction
├── skills/config-to-markdown/  LLM instructions and references
├── hooks/                    Conversion state and generation flow
├── lib/utils/                Optional browser settings storage
├── styles/                   Style modules
├── types/                    Shared TypeScript types
└── constant/                 UI strings
```
