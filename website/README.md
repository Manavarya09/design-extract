This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## AI provider (designlang Cloud)

Every AI feature (the design assistant, the AI brand guidelines, Verified Clone kits) goes through one module, `lib/ai/provider.js`. Atlas Cloud is the default (OpenAI-compatible Chat Completions over `lib/ai/chat-completions.js`). OpenAI (official `openai` package, Responses API) and Anthropic stay as fallbacks. The order is Atlas, then OpenAI, then Anthropic, by whichever key is set.

| Variable | Meaning |
|---|---|
| `ATLAS_API_KEY` | Atlas Cloud server key. Selects Atlas unless `AI_PROVIDER` says otherwise. |
| `ATLAS_BASE_URL` | Default `https://api.atlascloud.ai/v1` (the `/v1` is required). Any OpenAI-compatible base URL works. |
| `ATLAS_MODEL`, `ATLAS_MODEL_FAST` | Main and cheap model ids (default `moonshotai/kimi-k3.1-pro` and `zai-org/glm-5.3-flash`). |
| `ATLAS_STRUCTURED` | `json_object` (default), `json_schema` or `prompt`: how structured output is requested. It steps down by itself if the host rejects it, and replies are schema-checked with one repair retry. |
| `OPENAI_API_KEY` | OpenAI server key. Used when no Atlas key is set, or with `AI_PROVIDER=openai`. |
| `ANTHROPIC_API_KEY` | Fallback provider key. |
| `AI_PROVIDER` | `atlas`, `openai` or `anthropic`. Default: the first of atlas, openai, anthropic whose key is set. |
| `OPENAI_MODEL`, `OPENAI_MODEL_FAST` | Main and cheap model ids (default `gpt-6.1-sol` and `gpt-6-luna`). Any id works. |
| `OPENAI_REASONING` | `off` for a model that rejects reasoning parameters. |
| `AI_PRICES` | JSON price overrides, USD per million tokens: `{"model":{"input":1,"output":4}}`. |
| `ASSISTANT_KEY_SECRET` | Enables encrypted bring-your-own keys (OpenAI `sk-...` or Anthropic `sk-ant-...`). Atlas keys have no documented prefix, so they cannot be told apart from OpenAI keys: Atlas is a server key only. |

With no provider key the guidelines writer and kits answer `503` with an explanation and charge no credits. The assistant asks the user to add their own key.

New AI features should import `createAI` and `resolveProvider` from `lib/ai/provider.js` and never call a vendor API directly.
