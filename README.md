# Inforiver Config Converter

Converts Inforiver and Power BI visual configurations into readable Markdown briefs that can be used to recreate the visual in Plan. The conversion is done by a large language model (LLM) guided by Markdown skill files.

Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, and shadcn/ui components (Radix UI).

> **Public deployment:** The app has no sign-in or rate limiting. When `DEFAULT_MODEL_KEY` is set on a hosted deployment, anyone who can open the app can use that key through the Default provider. Use a free model or a key with a spending limit.

## Features

- **Input:** paste a visual config, browse for a file, or drag and drop a `.json` or `.pbix` file. After an import, choose the visuals or remove the file before you type another config. The config is read-only while Markdown is generating. Press Cmd+F or Ctrl+F in the editor to search the config, or to replace text in it.
- **Choose visuals:** when a file has more than one visual, a dialog lists them by page so you can convert only the pages or visuals you need. Only Inforiver visuals are selected at first; you can select any other visual too.
- **PBIX import:** finds every visual (Inforiver, built-in, or custom) across all report pages, including text boxes, shapes, images, and buttons. Formatting expressions are converted to plain values, and the briefs are grouped by page. The PBIX must use the enhanced report format (PBIR).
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
| `APP_ALLOWED_HOSTS` | For custom domains | Comma-separated hosts the app is served from, for example `converter.example.com`. Not needed for `localhost` or `*.vercel.app` domains. |

Example:

```sh
DEFAULT_MODEL_KEY=<your-openrouter-key>
DEFAULT_MODEL_ID=<openrouter-model-id>
```

Do not prefix these variables with `NEXT_PUBLIC_`; that would include them in the browser bundle.

## Scripts

| Command | Description |
| --- | --- |
| `yarn dev` | Starts the development server on `127.0.0.1:5178`. |
| `yarn typecheck` | Runs the TypeScript compiler without emitting files. |
| `yarn build` | Type-checks and creates the optimized production build in `.next/`. |
| `yarn start` | Serves the production build on `127.0.0.1:5178`. Run `yarn build` first. |

All scripts use the webpack builder (`--webpack`), which the Markdown skill import (`.md` as raw text) requires.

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

Custom providers on `localhost` cannot be reached from Vercel. A conversion on Vercel can take up to 290 seconds per visual, because the Hobby plan stops a function after 300 seconds. On your own computer the limit is 500 seconds.

## LLM providers

Every provider is called through the same server route, `POST /api/model`. The browser never calls a provider directly.

| Provider | Settings | Notes |
| --- | --- | --- |
| Default | None in the UI | Key and model come from `.env`. The browser sends only the provider name. |
| OpenAI | API key, model | Uses the Chat Completions API. |
| Azure OpenAI | Endpoint, deployment, API version, API key | Uses the deployment's Chat Completions endpoint. |
| Hugging Face | API key, model | Model IDs can be searched from Settings or entered manually. |
| Custom | Base URL, protocol, model, API key | Any OpenAI-compatible or Anthropic Messages API endpoint, for example Gemini at `https://generativelanguage.googleapis.com/v1beta/openai`. Local endpoints must be reachable from the Next.js server. |

**Test connection** in Settings sends a short fixed prompt, not your config. The provider may charge for this request.

Provider requests time out after 500 seconds, or 290 seconds on Vercel.

## Security and data handling

- **Default provider key:** stays on the server and is never sent to the browser.
- **Other provider keys:** sent to the local server with each request, used for that provider call only, and not logged or stored by the server.
- **Remember key:** when turned on, stores the full LLM settings, including the key, in the browser's `localStorage`, where any script on the page can read it. Leave it off on shared devices. Turning it off and saving removes the stored settings.
- **Request checks:** the server route accepts only same-origin requests from `localhost`, the Vercel deployment domains, or `APP_ALLOWED_HOSTS`, with a JSON body of 4 MiB or less. These checks block other websites from calling the API from a browser, but they do not stop direct HTTP clients. There is no sign-in or rate limiting.
- **Outbound URLs:** Azure OpenAI and Custom accept any provider URL. URLs must use HTTPS (HTTP is allowed only for `localhost`), cannot contain credentials, and provider redirects are not followed.
- **Data sent to the LLM:** the visual config is sent to the selected provider. Review your organization's data policy before converting sensitive reports.

## Customizing the conversion

The conversion rules live in `src/server/skills/config-to-markdown`, which contains only Markdown:

- `SKILL.md` tells the model how to identify the visual and which skill to follow.
- `references/` has one skill per visual family: Inforiver Matrix, Inforiver Charts, and
  `unknown-visuals.md` for all Power BI and custom visuals.

All skill files are sent together as the system prompt, and each visual is one model request. The
model picks the skill and writes the whole brief, so review the result for large configurations.

To support another visual family, add its Markdown reference, add a row to the table in `SKILL.md`,
and add the file to `skillPrompt` in `src/server/modelProvider.ts`.

The config is validated and cleaned before conversion: switched-off features, values behind a
disabled toggle, small-multiple and variance options when nothing bound uses them, empty values,
canvas sizes/positions, runtime/toolbar/export state, settings for other chart types, and per-field
copies of default settings are removed. Conditional formatting rules based on unbound measures are
reduced to their names. Saved row order is retained even when interactive row reordering is
disabled, and the names and emails of people who created or changed items are removed. IDs in
formulas are replaced with row and column names. Cell formats saved as numeric codes are not sent.
The rest is sent as a compact YAML-like outline.

## Troubleshooting

| Message | Fix |
| --- | --- |
| The default provider is unavailable | Set `DEFAULT_MODEL_KEY` and `DEFAULT_MODEL_ID` in `.env`, check that the key is valid, and restart the server. |
| This PBIX uses the legacy report format | In Power BI Desktop, turn on the enhanced report format (PBIR), save the file, and try again. |
| Port 5178 is already in use | Stop the other process, or change the port in the `package.json` scripts. |

## Project structure

```text
src/
├── App.tsx                     Main screen, theme, and settings
├── app/                        Next.js layout, page, and the /api/model route
├── features/
│   ├── config-converter/       Converter screen
│   │   └── components/         JSON editor, visual picker, Markdown preview
│   ├── onboarding/             Quick start guide
│   └── settings/               Provider and theme settings
├── components/
│   ├── layout/                 App header and page layout
│   └── ui/                     Reusable UI parts
├── hooks/                      Conversion state and progress
├── services/                   Calls to /api/model
├── utils/
│   ├── config.ts               Prepares the config for the model, describes visuals, joins briefs
│   ├── cleanConfig.ts          Removes settings that do not change the visual
│   ├── readVisualFile.ts       Reads .json and .pbix files
│   ├── json.ts                 Small JSON helpers used by most files
│   ├── providerSettings.ts     Checks provider settings
│   └── storage.ts              Saves settings and the tour state in the browser
├── server/                     Server-only code: request checks, prompt, provider requests
│   └── skills/                 Instructions for the model, in Markdown
├── types/                      TypeScript types
├── constant/                   UI text and provider list
└── styles/                     Theme colors, JSON editor and Markdown CSS
```
