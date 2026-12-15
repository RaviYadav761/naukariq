// AI tool guides. Every claim here is taken from the vendor's own page and carries
// the date it was checked, so a stale line is visible rather than silent.
export type AiTool = {
  slug: string;
  vendor: string;
  plans: [string, string, string][];
  plansSource: string;
  name: string;
  tagline: string;
  what: string;
  free: string;
  paid: string;
  steps: [string, string][];
  faqs: [string, string][];
  official: string;
  docs?: string;
  checked: string;
  // A guide that owns its own route (app/ai/<slug>/page.tsx) because it needs
  // sections the shared template does not have. It still appears on the hub and
  // in the pricing table.
  custom?: boolean;
};

export const AI_CHECKED = '13 December 2026';

export const AI_TOOLS: AiTool[] = [
  {
    slug: 'gemini',
    vendor: 'Google',
    plans: [
      ['Free', '$0', 'Sign in with a Google account and chat at gemini.google.com.'],
      ['Google subscription', 'not listed here', 'Higher usage limits and extra features. Google publishes the current plans and prices on its own subscriptions page; this page will not quote a number it cannot keep current.'],
    ],
    plansSource: 'https://gemini.google.com/subscriptions',
    name: 'Gemini',
    tagline: 'Google\'s chat assistant, free to open in a browser at gemini.google.com.',
    what:
      'Gemini is Google\'s assistant, and it runs in the browser at gemini.google.com, in the Gemini app, and inside Google apps. It answers questions, works with files and images, and keeps a chat history against your Google account. The page you land on is a single prompt box with a model picker and a sidebar of past chats.',
    free:
      'Opening gemini.google.com and using it needs no card: you sign in with a Google account and start a chat. Google also sells higher-usage subscriptions; the current plans and their prices are on Google\'s own subscriptions page, which is the only place worth checking because they change.',
    paid:
      'Higher limits and extra features come with a Google subscription. Check the price on Google\'s page rather than a blog: this guide does not quote a number it cannot keep current.',
    steps: [
      ['Open gemini.google.com', 'Sign in with a Google account. The prompt box is the only thing you need at first.'],
      ['Type what you want, not a search query', 'Instead of "best laptops 2026", write "compare three laptops under 60k for video editing and tell me which one wins on battery".'],
      ['Attach a file when it helps', 'The attach button next to the prompt box takes images and documents. A screenshot plus "what is wrong with this spreadsheet formula" works better than describing it.'],
      ['Check the answer against the source', 'Gemini can be wrong with confidence. When an answer matters, ask it for the link it used and open that link yourself.'],
      ['Keep the good chats', 'Past chats sit in the sidebar. Rename the ones you reuse instead of starting from zero every time.'],
    ],
    faqs: [
      ['Is Gemini free?', 'Yes, you can open gemini.google.com and chat without paying. Higher usage limits and extra features come with a Google subscription.'],
      ['Do I need to install anything?', 'No. It runs in the browser. There is also an app for phones if you prefer it.'],
      ['Can Gemini read my Google Drive files?', 'It can work with files you attach or connect, and what it can reach depends on the settings on your account. Check Google\'s own privacy settings page before connecting anything you would not share.'],
      ['Does it remember what I said last week?', 'Chats are saved in the sidebar against your account, so you can reopen them. Whether a new chat remembers older ones depends on your settings.'],
      ['Is it good at images?', 'It handles images and can create them. For anything you will publish, check the result yourself: generated images often carry small errors.'],
    ],
    official: 'https://gemini.google.com/',
    docs: 'https://support.google.com/gemini/',
    checked: AI_CHECKED,
  },
  {
    slug: 'chatgpt',
    vendor: 'OpenAI',
    plans: [
      ['Free', '$0', 'Open chatgpt.com, sign in and chat.'],
      ['Go', 'not listed here', 'Higher limits than Free. OpenAI lists the price on its pricing page.'],
      ['Plus', 'not listed here', 'Advanced reasoning models with GPT-6.3, more messages, uploads and image creation.'],
      ['Pro', 'not listed here', 'Pro reasoning on GPT-6 Astra, longer sessions, more deep research and image creation.'],
    ],
    plansSource: 'https://chatgpt.com/pricing',
    name: 'ChatGPT',
    tagline: 'OpenAI\'s assistant, with a free tier and paid plans listed on its pricing page.',
    what:
      'ChatGPT is OpenAI\'s assistant, used in the browser at chatgpt.com and in its apps. It answers questions, writes and edits text, works with files, and can run longer research tasks. OpenAI publishes its plan list and what each plan includes on chatgpt.com/pricing.',
    free:
      'There is a free way in: open chatgpt.com, sign in and start a chat. The paid tiers add more messages, more uploads, image creation and the stronger reasoning models; OpenAI lists which model each plan gets on its pricing page.',
    paid:
      'At the time of checking, OpenAI listed Go, Plus and Pro tiers for individuals, with the advanced reasoning model GPT-6.3 on Plus and Pro reasoning on GPT-6 Astra. Prices are on the vendor page and change, so read them there.',
    steps: [
      ['Open chatgpt.com and sign in', 'A free account is enough to start.'],
      ['Give it the shape of the answer you want', '"Three bullets, one line each, no preamble" gets a usable answer; "tell me about pricing" gets an essay.'],
      ['Paste the real material', 'For editing or analysis, paste the actual text or attach the file. Answers about "my document" are guesses unless it can see the document.'],
      ['Ask it to show its working on facts', 'For anything factual, ask for the source and open it. A confident answer is not a checked answer.'],
      ['Move long work into one chat', 'Keeping one task in one chat keeps the context; starting a new chat resets it.'],
    ],
    faqs: [
      ['Is ChatGPT free?', 'Yes, there is a free tier. Paid plans add higher limits, more uploads, image creation and stronger models; OpenAI lists them on chatgpt.com/pricing.'],
      ['Which model am I talking to?', 'The model picker in the chat window names it. Free and paid plans get different models, and OpenAI\'s pricing page says which.'],
      ['Can it browse the web?', 'It can search when the feature is switched on for your plan and in your region. Ask it to cite links and open them yourself.'],
      ['Is my chat private?', 'OpenAI\'s privacy policy and the data controls in settings govern this, and they differ by plan. Read the settings page rather than a blog summary.'],
      ['What is it worst at?', 'Recent facts, exact numbers and anything it cannot see. It will still answer, so verify before you publish.'],
    ],
    official: 'https://chatgpt.com/',
    docs: 'https://help.openai.com/',
    checked: AI_CHECKED,
  },
  {
    slug: 'claude',
    vendor: 'Anthropic',
    plans: [
      ['Free', '$0', 'Chat on web, desktop and mobile, web search, file creation, code running, memory, Artifacts. Usage limits every 5 hours and every week.'],
      ['Pro', '$17/mo annual ($200 up front), $20 monthly', 'More usage, Claude Code, Projects, more models, Claude in Chrome and Microsoft 365.'],
      ['Max', '$100/mo', '5x Pro usage, Fable included up to half the weekly limit, $100 a month in API credits.'],
      ['Ultra', '$200/mo', 'No 5-hour limit and 10x usage over Max, for the longest tasks.'],
    ],
    plansSource: 'https://claude.com/pricing',
    name: 'Claude',
    tagline: 'Anthropic\'s assistant: a free tier, then Pro, Max and Ultra plans.',
    what:
      'Claude is Anthropic\'s assistant, at claude.com and in its apps. It is used for writing, analysis, code and long documents, and it can search the web, create files and run code. Anthropic lists the plans and what each one includes on claude.com/pricing.',
    free:
      'The Free plan costs $0 and includes web, desktop and mobile chat, web search, file creation, code running, memory across conversations and Artifacts. Anthropic notes usage limits every 5 hours and every week on this plan.',
    paid:
      'At the time of checking, Anthropic listed Pro at $17 per month on annual billing ($200 up front) or $20 month to month, Max at $100, and Ultra at $200, each adding usage and features over the one below.',
    steps: [
      ['Open claude.com and sign in', 'The free plan is enough to test it properly.'],
      ['Start with the document, not the question', 'Paste the draft, the data or the code first, then say what you want done with it.'],
      ['Use Artifacts for anything visual', 'Ask for a table, a chart or a small app and it appears beside the chat, where you can edit it.'],
      ['Set a project for repeated work', 'Projects keep the background material in one place so you do not paste the same files every day.'],
      ['Watch the usage window', 'On the free plan the limits reset every few hours. If you hit one, that is the plan working as described, not a bug.'],
    ],
    faqs: [
      ['Is Claude free?', 'Yes. The Free plan costs $0 and includes chat on web, desktop and mobile, web search, file creation, code running, memory and Artifacts, with usage limits every 5 hours and every week.'],
      ['How much is Pro?', 'Anthropic listed $17 per month with annual billing ($200 up front) or $20 billed monthly, checked 13 December 2026. Check claude.com/pricing before you buy.'],
      ['What is an Artifact?', 'A separate panel next to the chat that holds something Claude built for you, such as a document, a table or a small interactive page, which you can keep editing.'],
      ['Can it read long PDFs?', 'It accepts files and long text, subject to the limits of your plan. For a long contract, ask for specific clauses rather than a summary of everything.'],
      ['Does it run code?', 'Yes, code execution is listed on the Free plan. Treat the output as a draft: check the numbers it produces.'],
    ],
    official: 'https://claude.com/',
    docs: 'https://support.anthropic.com/',
    checked: AI_CHECKED,
  },
  {
    slug: 'perplexity',
    vendor: 'Perplexity',
    custom: true,
    plans: [
      ['Free', '$0', 'Open perplexity.ai and ask. The pricing page prints no price or question limit for the free plan; the Pro card is written as "Everything in Free and:", so free is the base plan.'],
      ['Pro', '$17 /month annual', 'Expanded Computer access, deep research, access to top AI models, picking between models, creating documents and apps, more usage limits and memory.'],
      ['Max', '$167 /month annual', 'Maximum Computer usage, early access to Teammate, 10,000 monthly credits, expert level research, frontier AI models, highest usage limits and memory, priority access to new features.'],
    ],
    plansSource: 'https://www.perplexity.ai/pro',
    name: 'Perplexity',
    tagline: 'A search-first assistant: you ask a question and it answers with the sources it used. Free to open at perplexity.ai; Pro and Max add the top models, deep research and more usage.',
    what:
      'Perplexity is an answer engine rather than a plain chatbot. Its home page asks "What do you want to know?" and promises "fast and accurate answers from the most trusted sources". The answer comes with the pages it used, so you can open a source and check the claim instead of taking the answer on faith. On the paid plans the same product also runs what Perplexity calls Computer, which builds apps, documents and tools from a prompt.',
    free:
      'Open perplexity.ai and ask. The pricing page does not print a price or a question limit for the free plan; it describes Pro as "Everything in Free and:", which makes free the base plan.',
    paid:
      'Pro adds model choice, deep research, Computer and higher limits. Max adds maximum Computer usage, 10,000 monthly credits and frontier models. Both are printed as annual-billing prices, so this page quotes them that way and does not print a monthly figure the vendor page does not show.',
    steps: [
      ['Open perplexity.ai', 'Type a question the way you would ask a person. You can do this before you sign up.'],
      ['Read the answer, then the sources', 'Every answer lists the pages it used. Click a source before you trust a number or a date.'],
      ['Ask a follow-up instead of starting over', 'The thread keeps the context, so "and for a student budget?" works.'],
      ['Pay only if you need the top models', 'Pro adds model choice, deep research, Computer and higher limits. If you only ask a few questions a week, the free plan is enough.'],
    ],
    faqs: [
      ['Is Perplexity free?', 'Yes. You can open perplexity.ai and ask questions without paying. Pro and Max are the paid plans.'],
      ['How much does Perplexity Pro cost?', 'The pricing page printed $17 a month, when billed annually, on 13 December 2026. Max printed $167 a month on the same basis.'],
      ['What is the price in rupees?', 'The pricing page shows US dollars, so this page does not print a rupee figure. What your card is charged in rupees depends on your bank; check the amount on the checkout page before you pay.'],
      ['Does Perplexity show where the answer came from?', 'Yes. Answers come with the sources they used, and each source is a link you can open and check.'],
      ['What is Perplexity Computer?', 'It is the feature the paid plans describe as building apps, documents and tools from a prompt. The pricing page gives Pro and Max a credit allowance for it.'],
      ['Do the top AI models need a paid plan?', 'The pricing page lists access to top AI models and picking between them as Pro features, so on the free plan you are not choosing the model.'],
    ],
    official: 'https://www.perplexity.ai/',
    docs: 'https://www.perplexity.ai/help-center',
    checked: AI_CHECKED,
  },
  {
    slug: 'deepseek',
    vendor: 'DeepSeek',
    custom: true,
    plans: [
      ['API', 'not listed here', 'DeepSeek bills per token on its API docs page, not a monthly subscription: deepseek-flash from $0.15 per 1M input tokens and deepseek-v4-pro from $0.66, both at the off-peak rate. The chat app at chat.deepseek.com prints no price before login, so this page does not quote one.'],
    ],
    plansSource: 'https://api-docs.deepseek.com/quick_start/pricing',
    name: 'DeepSeek',
    tagline: 'Two API models, an OpenAI-compatible endpoint, and a price that halves outside peak hours. Here are the numbers DeepSeek publishes, with the peak window already converted to IST.',
    what:
      'DeepSeek sells API access to two of its own models and also runs a chat app. The API speaks the OpenAI format, and an Anthropic-format endpoint as well, so an existing OpenAI or Anthropic SDK integration works after you change three things: the base URL, the key and the model name.',
    free:
      'The API is not free: DeepSeek bills per token, starting at $0.15 per 1M input tokens for deepseek-flash at the off-peak rate. The chat app is a separate product with its own sign-up, and this page does not quote a price for it because the app does not print one before login.',
    paid:
      'Per-token API pricing in two tiers: deepseek-flash at $0.15 input and $0.60 output per 1M tokens off-peak, deepseek-v4-pro at $0.66 and $1.98, with peak rates exactly double. Cache-hit input is priced lower than cache-miss input.',
    steps: [
      ['Make an API key', 'Sign in on DeepSeek\'s platform and create a key. Treat it like a password: it is billed per token.'],
      ['Point your existing SDK at DeepSeek', 'Use base_url https://api.deepseek.com with the OpenAI SDK, or https://api.deepseek.com/anthropic with the Anthropic SDK. No rewrite needed.'],
      ['Pick the model name', 'deepseek-flash is the cheaper one and the only one that reads images. deepseek-v4-pro costs more per token.'],
      ['Schedule heavy jobs off-peak', 'Off-peak is half price. In India, peak is 06:30-09:30 and 11:30-15:30 IST on weekdays, so a batch job run in the evening or overnight pays the off-peak rate.'],
    ],
    faqs: [
      ['Is the DeepSeek API free?', 'No. DeepSeek bills per token: the prices on its API docs page start at $0.15 per 1M input tokens (cache miss, off-peak, flash model).'],
      ['What are the two DeepSeek models?', 'deepseek-flash, served by DeepSeek-V4.1-Flash-1017, and deepseek-v4-pro, served by DeepSeek-V4-Pro-0813. Both take a 1M-token context and return up to 384K tokens.'],
      ['When is DeepSeek cheaper?', 'Off-peak prices are half the peak price. Peak is 01:00-04:00 and 06:00-10:00 UTC, Monday to Friday, excluding Chinese public holidays. In India that is 06:30-09:30 and 11:30-15:30 IST.'],
      ['Can I use the OpenAI SDK with DeepSeek?', 'Yes. DeepSeek\'s docs give an OpenAI-format base URL (https://api.deepseek.com) and an Anthropic-format one (https://api.deepseek.com/anthropic), so the OpenAI or Anthropic SDK works after you change the base URL, key and model name.'],
      ['Which model can read images?', 'The flash model lists vision support; the pro model lists vision as not supported.'],
      ['Does the chat app cost the same as the API?', 'They are separate products. This page covers the API prices, which DeepSeek publishes on its docs site. The chat app at chat.deepseek.com asks you to sign up or log in, and this page does not quote a price for it because the app does not print one before login.'],
    ],
    official: 'https://www.deepseek.com/',
    docs: 'https://api-docs.deepseek.com/',
    checked: AI_CHECKED,
  },
];

export const aiTool = (slug: string) => AI_TOOLS.find((t) => t.slug === slug);
