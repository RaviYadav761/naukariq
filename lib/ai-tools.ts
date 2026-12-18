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
  // Deeper sections. Optional so the older guides keep rendering unchanged.
  deep?: string[]; // extra paragraphs under "What it is"
  fits?: [string, string[]][]; // ["Good fit", [...]], ["Poor fit", [...]]
  freeRows?: [string, string][]; // free plan, line by line
  alts?: [string, string, string?][]; // name, one line, optional internal href
  compare?: string[][]; // first row is the header
  charts?: boolean; // LLM token price/usage charts; only for model vendors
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
    fits: [
      ['Good fit', [
        'People already living in Google apps who want an assistant in the same account.',
        'Quick questions and drafts where opening a browser tab is the whole workflow.',
        'Anyone testing an assistant before paying for one.',
      ]],
      ['Poor fit', [
        'Work that needs a fixed, published price before you start. Google sells higher usage as a subscription and the price moves.',
        'Anything that must stay off Google servers.',
        'Teams that need admin controls and audit trails on the assistant itself.',
      ]],
    ],
    freeRows: [
      ['Chat in the browser and the app', 'included, sign in with a Google account'],
      ['Working with files and images', 'included'],
      ['Chat history against your account', 'included'],
      ['Higher usage limits', 'paid Google subscription'],
    ],
    alts: [
      ['ChatGPT', 'OpenAI assistant with published plan prices.', '/ai/chatgpt/'],
      ['Claude', 'Anthropic assistant, strong on long documents.', '/ai/claude/'],
      ['Perplexity', 'Answer engine that cites its sources.', '/ai/perplexity/'],
    ],
    compare: [
      ['Tool', 'Free tier', 'Best at'],
      ['Gemini', 'Free with a Google account', 'Work inside Google apps'],
      ['ChatGPT', 'Unlimited text chats, limited uploads and research', 'General work and files'],
      ['Claude', 'Free with limits every 5 hours and every week', 'Long documents and editing'],
    ],
    deep: [
      'The free plan is the whole product for most people: sign in with a Google account, ask, and the answer comes back in the same window. Google sells higher usage as a subscription rather than putting a card in front of the chat.',
      'The reason to pick it over another assistant is context, not model quality: it lives in the same account as Google apps, so the things you already have there are easier to bring into a conversation.',
    ],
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
      ['What does the paid subscription add?', 'Higher usage limits and extra features. Google publishes the current plans and prices on its own subscriptions page, so this page does not quote a number it cannot keep current.'],
    ],
    official: 'https://gemini.google.com/',
    docs: 'https://support.google.com/gemini/',
    checked: AI_CHECKED,
  },
  {
    slug: 'chatgpt',
    vendor: 'OpenAI',
    plans: [
      ['Free', '$0', 'Unlimited text chats. Uploads, image creation, voice, deep research and memory are limited.'],
      ['Go', '$8/mo', 'More messages with tools, more uploads, more image creation, more voice chats, longer memory. OpenAI notes this plan may include ads.'],
      ['Plus', '$20/mo', 'Advanced reasoning models, expanded uploads, image creation, deep research, memory and projects.'],
      ['Pro', 'from $100/mo', 'The top individual tier: OpenAI lists it as the highest usage and access level for individuals.'],
    ],
    plansSource: 'https://openai.com/chatgpt/pricing/',
    name: 'ChatGPT',
    tagline: 'OpenAI assistant: free tier with unlimited text chats, then Go, Plus and Pro.',
    what:
      'ChatGPT is OpenAI assistant, used at chatgpt.com and in its desktop and mobile apps. You type a question or paste a document, it answers in text, and the conversation keeps its context so you can ask follow-up questions without repeating yourself.',
    deep: [
      'Out of the box it does four kinds of work: writing and editing text, answering questions against what it already knows, reading files you upload, and running longer research tasks that take several steps before answering. The desktop app adds Codex, which writes and runs code in a local project.',
      'What separates the plans is not the chat window, it is how often you hit a limit. Every plan uses the same interface; the paid ones raise the message, upload, image and research limits and unlock the stronger reasoning models.',
    ],
    fits: [
      ['Good fit', [
        'Anyone who wants a general assistant for writing, summarising and quick research without a subscription.',
        'People who upload a few files a week and want them summarised or rewritten.',
        'Developers who want Codex on the desktop without paying for a separate coding tool.',
      ]],
      ['Poor fit', [
        'Teams that need admin controls and shared workspaces: that is the Business and Enterprise tier, not the individual plans.',
        'Anyone who needs a fixed, predictable monthly message count. OpenAI describes the free limits as limited, not numbered.',
        'Work that must stay on your own hardware. The hosted product runs on OpenAI servers.',
      ]],
    ],
    freeRows: [
      ['Unlimited text chats', 'included on Free'],
      ['Messages with uploads', 'limited on Free'],
      ['Image creation', 'limited on Free'],
      ['Voice chats', 'limited on Free'],
      ['Deep research', 'limited on Free'],
      ['Memory and context', 'limited on Free'],
      ['Codex on desktop', 'limited access on Free'],
    ],
    alts: [
      ['Claude', 'Anthropic assistant, strong on long documents and careful edits.', '/ai/claude/'],
      ['Gemini', 'Google assistant, tied into Google own apps.', '/ai/gemini/'],
      ['Perplexity', 'Answer engine with sources cited next to each claim.', '/ai/perplexity/'],
    ],
    compare: [
      ['Tool', 'Free tier', 'Best at'],
      ['ChatGPT', 'Unlimited text chats, limited uploads, images, voice, research', 'General work, files, a bit of everything'],
      ['Claude', 'Free tier with usage limits every 5 hours and every week', 'Long documents and editing'],
      ['Gemini', 'Free tier on Google models', 'Work inside Google apps'],
      ['Perplexity', 'Free searches with cited sources', 'Research where you need the source'],
    ],
    free:
      'The Free plan costs $0 a month and gives unlimited text chats. Uploads, image creation, voice, deep research and memory are limited on that plan, not unlimited.',
    paid:
      'At the time of checking, OpenAI listed Go at $8 a month, Plus at $20 a month and Pro from $100 a month for individuals. Go raises the limits and may include ads; Plus adds the advanced reasoning models.',
    steps: [
      ['Open chatgpt.com and sign in', 'A free account is enough to start.'],
      ['Give it the shape of the answer you want', '"Three bullets, one line each, no preamble" gets a usable answer; "tell me about pricing" gets an essay.'],
      ['Paste the real material', 'For editing or analysis, paste the actual text or attach the file. Answers about "my document" are guesses unless it can see the document.'],
      ['Ask it to show its working on facts', 'For anything factual, ask for the source and open it. A confident answer is not a checked answer.'],
      ['Move long work into one chat', 'Keeping one task in one chat keeps the context; starting a new chat resets it.'],
    ],
    faqs: [
      ['Is ChatGPT free?', 'Yes. The Free plan costs $0 a month and gives unlimited text chats. Uploads, image creation, voice, deep research and memory are limited on that plan.'],
      ['What is the difference between ChatGPT Free and Plus?', 'Plus costs $20 a month and adds the advanced reasoning models, higher upload and image limits, expanded deep research, memory and projects. Free keeps the same chat window with lower limits.'],
      ['Does the free plan have ads?', 'OpenAI pricing page marks ads on the $8 Go plan, not on Free. Read the vendor page before relying on that, since it is a pricing detail that changes.'],
      ['Can I use ChatGPT without an account?', 'You need to sign in to use chatgpt.com, so an account is required even on the free plan.'],
      ['Is ChatGPT good enough without paying?', 'For everyday writing and questions, yes: the chat itself is unlimited on Free. You start needing Plus when you hit the upload, image or research limits often enough to interrupt your work.'],
      ['What can I use instead of ChatGPT for free?', 'Claude, Gemini and Perplexity all have free tiers. Claude tends to suit long documents, Gemini suits work inside Google apps, and Perplexity suits research where you want the source shown.'],
    ],
    official: 'https://chatgpt.com/',
    docs: 'https://help.openai.com/',
    checked: '17 December 2026',
  },
  {
    slug: 'claude',
    vendor: 'Anthropic',
    plans: [
      ['Free', '$0', 'Chat on web, desktop and mobile, web search, file creation, code running, memory, Artifacts. Usage limits every 5 hours and every week.'],
      ['Pro', '$17/mo annual ($200 up front), $20 monthly', 'More usage, Claude Code, Projects, more models, Claude in Chrome and Microsoft 365.'],
      ['Max', '$100/mo', '5x Pro usage, one model paid with usage credits, $100 a month in API credits.'],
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
    fits: [
      ['Good fit', [
        'People working with long documents: contracts, transcripts, research papers.',
        'Writers who want careful line edits rather than a rewrite in someone else style.',
        'Developers who want Claude Code inside the same subscription as the chat.',
      ]],
      ['Poor fit', [
        'Anyone who needs unlimited messages on a free plan: Anthropic applies usage limits every 5 hours and every week.',
        'Work that needs image generation. Claude works with documents and code, not image creation.',
        'Teams that need admin controls and shared billing, which sit on the business plans.',
      ]],
    ],
    freeRows: [
      ['Chat on web, desktop and mobile', 'included on Free'],
      ['Web search', 'included on Free'],
      ['File creation and code running', 'included on Free'],
      ['Memory across conversations', 'included on Free'],
      ['Usage limits', 'every 5 hours and every week on Free'],
    ],
    alts: [
      ['ChatGPT', 'OpenAI assistant with a free tier and Codex on the desktop.', '/ai/chatgpt/'],
      ['Gemini', 'Google assistant inside Google apps.', '/ai/gemini/'],
      ['Perplexity', 'Answer engine with sources cited beside each claim.', '/ai/perplexity/'],
    ],
    compare: [
      ['Tool', 'Free tier', 'Best at'],
      ['Claude', 'Free with limits every 5 hours and every week', 'Long documents and careful edits'],
      ['ChatGPT', 'Unlimited text chats, limited uploads and research', 'General work and files'],
      ['Gemini', 'Free tier on Google models', 'Work inside Google apps'],
    ],
    deep: [
      'The free plan is a real product rather than a demo: web search, file creation, code running, memory across conversations and Artifacts all work without paying. What Anthropic limits is usage, on a rolling window of hours and a weekly cap.',
      'The paid tiers buy usage and tooling rather than a different assistant: Pro raises the limits and adds Claude Code and Projects, and the higher tiers multiply the usage again. If you hit the free window regularly, that is the signal to pay.',
    ],
    steps: [
      ['Open claude.com and sign in', 'The free plan is enough to test it properly.'],
      ['Start with the document, not the question', 'Paste the draft, the data or the code first, then say what you want done with it.'],
      ['Use Artifacts for anything visual', 'Ask for a table, a chart or a small app and it appears beside the chat, where you can edit it.'],
      ['Set a project for repeated work', 'Projects keep the background material in one place so you do not paste the same files every day.'],
      ['Watch the usage window', 'On the free plan the limits reset every few hours. If you hit one, that is the plan working as described, not a bug.'],
      ['Do I need a paid plan for Claude Code?', 'Yes. Anthropic lists Claude Code on the Pro plan and above, so the free plan covers the chat, not the coding tool.'],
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
    fits: [
      ['Good fit', [
        'Research where you need the source next to the claim, not a confident paragraph.',
        'Fact-checking a number or a date someone sent you.',
        'Anyone who wants to compare how different top models answer the same question.',
      ]],
      ['Poor fit', [
        'Long-form drafting. Perplexity is built to answer and cite, not to write your report.',
        'Work that needs a fixed published price per month: the pricing page prints annual-billing figures.',
        'Anything where a wrong citation would be costly without you opening the link.',
      ]],
    ],
    freeRows: [
      ['Ask questions at perplexity.ai', 'included, no price printed for Free'],
      ['Sources listed with each answer', 'included'],
      ['Choosing between top models', 'Pro feature'],
      ['Deep research and Computer', 'Pro and Max'],
    ],
    alts: [
      ['ChatGPT', 'General assistant with a free tier and web search.', '/ai/chatgpt/'],
      ['Claude', 'Strong on long documents and careful edits.', '/ai/claude/'],
      ['Gemini', 'Google assistant inside Google apps.', '/ai/gemini/'],
    ],
    compare: [
      ['Tool', 'Free tier', 'Best at'],
      ['Perplexity', 'Free to ask, sources with every answer', 'Research where the source matters'],
      ['ChatGPT', 'Unlimited text chats, limited uploads and research', 'General work and files'],
      ['Claude', 'Free with limits every 5 hours and every week', 'Long documents and editing'],
    ],
    deep: [
      'What separates it from a chat assistant is the answer format: the sources sit next to the claim, so checking is one click rather than a separate search. That makes it a better tool for verifying a number than for writing a report.',
      'The free plan is the base plan and the pricing page does not print a question limit for it. Pro and Max add model choice, deep research, Computer and higher limits, all printed as annual-billing prices.',
    ],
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
    fits: [
      ['Good fit', [
        'Developers already using the OpenAI or Anthropic SDK who want a cheaper endpoint.',
        'Batch jobs that can run outside the peak window, where the price halves.',
        'Projects that need a long context: both models list a 1M-token context.',
      ]],
      ['Poor fit', [
        'Anyone who wants a free chat product with a published price. The API is billed per token.',
        'Work that needs image input on the pro model: vision is listed on flash only.',
        'Teams that need a vendor contract and support SLA rather than a self-serve API key.',
      ]],
    ],
    freeRows: [
      ['API access', 'billed per token, not free'],
      ['deepseek-flash input (off-peak)', '$0.15 per 1M tokens'],
      ['deepseek-v4-pro input (off-peak)', '$0.66 per 1M tokens'],
      ['Peak pricing', 'exactly double the off-peak rate'],
      ['Cache-hit input', 'priced lower than cache-miss'],
    ],
    alts: [
      ['ChatGPT', 'A hosted assistant with a free tier.', '/ai/chatgpt/'],
      ['Claude', 'Anthropic models, also reachable through an API.', '/ai/claude/'],
      ['Gemini', 'Google models and a free chat tier.', '/ai/gemini/'],
    ],
    compare: [
      ['Tool', 'Free tier', 'Best at'],
      ['DeepSeek', 'No free API; per-token billing', 'Cheap API calls, long context'],
      ['ChatGPT', 'Unlimited text chats, limited uploads and research', 'General work and files'],
      ['Claude', 'Free with limits every 5 hours and every week', 'Long documents and editing'],
    ],
    deep: [
      'It is an API product first: you buy tokens, not a subscription, and the chat app is a separate thing with its own sign-up. That makes the pricing page a rate card rather than a plan list, and the rate card has two tiers.',
      'The two tiers are peak and off-peak, and the difference is exactly double. For a batch job that can wait, moving it out of the peak window halves the bill without changing anything else about the call.',
    ],
    steps: [
      ['Make an API key', 'Sign in on DeepSeek\'s platform and create a key. Treat it like a password: it is billed per token.'],
      ['Point your existing SDK at DeepSeek', 'Use base_url https://api.deepseek.com with the OpenAI SDK, or https://api.deepseek.com/anthropic with the Anthropic SDK. No rewrite needed.'],
      ['Pick the model name', 'deepseek-flash is the cheaper one and the only one that reads images. deepseek-v4-pro costs more per token.'],
      ['Schedule heavy jobs off-peak', 'Off-peak is half price. In India, peak is 06:30-09:30 and 11:30-15:30 IST on weekdays, so a batch job run in the evening or overnight pays the off-peak rate.'],
    ],
    faqs: [
      ['Is the DeepSeek API free?', 'No. DeepSeek bills per token: the prices on its API docs page start at $0.15 per 1M input tokens (cache miss, off-peak, flash model).'],
      ['What are the two DeepSeek models?', 'The API takes two model names, deepseek-flash and deepseek-v4-pro. Both list a 1M-token context and return up to 384K tokens; the flash model is the cheaper one.'],
      ['When is DeepSeek cheaper?', 'Off-peak prices are half the peak price. Peak is 01:00-04:00 and 06:00-10:00 UTC, Monday to Friday, excluding Chinese public holidays. In India that is 06:30-09:30 and 11:30-15:30 IST.'],
      ['Can I use the OpenAI SDK with DeepSeek?', 'Yes. DeepSeek\'s docs give an OpenAI-format base URL (https://api.deepseek.com) and an Anthropic-format one (https://api.deepseek.com/anthropic), so the OpenAI or Anthropic SDK works after you change the base URL, key and model name.'],
      ['Which model can read images?', 'The flash model lists vision support; the pro model lists vision as not supported.'],
      ['Does the chat app cost the same as the API?', 'They are separate products. This page covers the API prices, which DeepSeek publishes on its docs site. The chat app at chat.deepseek.com asks you to sign up or log in, and this page does not quote a price for it because the app does not print one before login.'],
    ],
    official: 'https://www.deepseek.com/',
    docs: 'https://api-docs.deepseek.com/',
    checked: AI_CHECKED,
  },
  {
    slug: 'canva',
    vendor: 'Canva',
    charts: false,
    plans: [
      ['Free', 'US$0/mo', '1.6M+ templates, 4.7M+ elements, 1000+ design types, one Brand Kit with 3 colours, limited AI allowance.'],
      ['Pro', 'US$18/mo', '3.6M+ templates, 141M+ elements, premium AI tools, 5 Brand Kits, high AI allowance, social scheduling.'],
      ['Business', 'US$25/mo per person', 'Everything in Pro plus 100 Brand Kits, approvals and on-brand AI.'],
      ['Enterprise', 'quoted', 'Canva lists it separately for larger organisations.'],
    ],
    plansSource: 'https://www.canva.com/pricing/',
    name: 'Canva',
    tagline: 'Browser design tool: a free plan with 1.6M+ templates, then Pro at US$18 a month.',
    what:
      'Canva is a browser design tool. You pick a template, drag text and images into it, and export a PNG, PDF or video. Nothing is installed, and the file lives in Canva cloud until you download it.',
    deep: [
      'The free plan is genuinely usable for one-off work: Canva lists 1.6 million templates and 4.7 million elements on it, plus an editor with more than 1000 design types. For a poster, a thumbnail or a simple presentation, that is usually enough.',
      'What the free plan restricts is the premium library and the AI allowance. Canva pricing page describes the free tier AI as limited and the Pro tier as high, with an AI Pass add-on available on Pro. It also limits the free Brand Kit to three colours.',
    ],
    fits: [
      ['Good fit', [
        'Someone who needs a poster, thumbnail or slide deck occasionally and does not want a design app.',
        'Small teams that want one shared place for templates before paying for a full design tool.',
        'People who already know Canva from school or work and just need the same thing at home.',
      ]],
      ['Poor fit', [
        'Print work that needs CMYK, bleed control and exact colour matching. Canva is built for screens first.',
        'Anyone whose brand has more than three colours and needs a proper Brand Kit: that starts on Pro at $18 a month.',
        'Teams that need approval flows and many brand kits: that is Business at $25 per person per month.',
      ]],
    ],
    freeRows: [
      ['Templates and elements', '1.6M+ templates, 4.7M+ elements'],
      ['Design types in the editor', '1000+'],
      ['Brand Kit', '1 kit, maximum 3 colours'],
      ['AI features', 'limited allowance'],
      ['Ads with AI and creative insights', 'included'],
    ],
    alts: [
      ['Gamma', 'Decks and documents from a prompt, if you want the layout generated.', '/ai/gamma/'],
      ['Figma', 'Interface and product design, strong on components and prototyping.'],
      ['ChatGPT', 'Writes the copy for a design, though it does not lay it out.', '/ai/chatgpt/'],
      ['Affinity', 'Canva own pro design apps, listed as included with Pro on Canva pricing page.'],
    ],
    compare: [
      ['Tool', 'Free tier', 'Best at'],
      ['Canva', '1.6M+ templates, 4.7M+ elements, limited AI', 'Fast social and presentation design'],
      ['Figma', 'Free plan for individuals', 'Product and interface design'],
      ['Adobe Express', 'Free tier with Adobe fonts', 'Template-first design with Adobe assets'],
    ],
    free:
      'The Free plan costs US$0 a month for one person and includes 1.6M+ templates, 4.7M+ elements, an editor with 1000+ design types, one Brand Kit with three colours and a limited AI allowance.',
    paid:
      'Pro costs US$18 a month and raises the library to 3.6M+ templates and 141M+ elements, adds premium AI tools, five Brand Kits and a high AI allowance. Business is US$25 per person a month with 100 Brand Kits and approvals.',
    steps: [
      ['Open canva.com and pick a format', 'Start from the format you need, not from a blank canvas: the templates are sorted that way.'],
      ['Search templates in your own words', 'Type the occasion and the shape, such as "hiring poster A4", rather than browsing categories.'],
      ['Check the element before you rely on it', 'Paid-only elements are marked in the editor. Swap them for free ones before you finish if you are on the free plan.'],
      ['Keep the brand kit small', 'On the free plan you get one kit with three colours. Set those three properly and reuse them.'],
      ['Export in the right format', 'PNG for screens, PDF for documents. For print work that needs CMYK, use a print-first tool.'],
    ],
    faqs: [
      ['Is Canva free?', 'Yes. The Free plan costs $0 a month for one person and includes 1.6M+ templates, 4.7M+ elements and an editor with 1000+ design types.'],
      ['What does Canva Pro add over Free?', 'Pro costs US$18 a month and raises the library to 3.6M+ templates and 141M+ elements, adds premium AI tools, five Brand Kits and a high AI allowance.'],
      ['How many brand colours can I save for free?', 'One Brand Kit with a maximum of three colours. Pro raises this to five kits, Business to 100.'],
      ['Does the free plan watermark my designs?', 'Canva pricing page lists templates and elements rather than watermarks. Paid-only elements are marked inside the editor, so check the element before you export.'],
      ['Can I use Canva free for commercial work?', 'Canva own terms cover commercial use. Read their licence terms before selling a design, since the rules differ between free and premium elements.'],
      ['Is Canva good for print?', 'It exports PDF, but it is built for screens. For CMYK print work with bleed control, use a print-first tool.'],
    ],
    official: 'https://www.canva.com/',
    docs: 'https://www.canva.com/help/',
    checked: '17 December 2026',
  },
  {
    slug: 'notion-ai',
    vendor: 'Notion',
    charts: false,
    plans: [
      ['Free', '$0/seat', 'Pages and databases with limited storage, a trial of Notion AI, basic forms and sites, Notion Calendar.'],
      ['Plus', '$10/seat/mo', 'Custom forms and sites, charts, collaborative blocks, file uploads. Still a trial of Notion AI.'],
      ['Business', '$20/seat/mo', 'Includes 1,500 Standard and 500 Select AI credits per seat/month. Free and Plus list a Notion AI trial, not ongoing access.'],
      ['Enterprise', 'quoted', 'Advanced controls for large organisations.'],
    ],
    plansSource: 'https://www.notion.com/pricing',
    name: 'Notion AI',
    tagline: 'AI inside a Notion workspace: a trial on Free, then the paid Notion tiers.',
    what:
      'Notion is a workspace: pages, databases and calendars in one place. Notion AI sits on top of that workspace, writing and summarising inside the page you are already in rather than in a separate chat window.',
    deep: [
      'The reason people care is context. Because the AI reads the page or database you point it at, it can summarise a meeting note you wrote last week, draft a doc from your own outline, or answer a question across your workspace.',
      'The pricing detail that matters most: Notion Free plan lists a trial of Notion AI, not ongoing AI access. Plus lists the same trial. If AI is the reason you are choosing Notion, read the vendor page carefully before you commit to a tier.',
    ],
    fits: [
      ['Good fit', [
        'Individuals already keeping notes and tasks in Notion who want summaries inside the same page.',
        'Small teams that want documents, databases and AI in one place instead of three tools.',
        'People who prefer working inside documents rather than a separate chat app.',
      ]],
      ['Poor fit', [
        'Anyone who wants unlimited AI on a free plan. Notion Free tier lists a trial, not ongoing access.',
        'Heavy code or agent work: that is a different class of tool.',
        'Teams needing enterprise admin controls: that is Notion Business and Enterprise tiers.',
      ]],
    ],
    freeRows: [
      ['Pages and databases', 'included, with limited storage'],
      ['Notion AI', 'trial on Free'],
      ['Forms and sites', 'basic'],
      ['Notion Calendar', 'included'],
      ['Databases with subtasks and dependencies', 'included'],
    ],
    alts: [
      ['ChatGPT', 'A separate chat assistant, not tied to a workspace.', '/ai/chatgpt/'],
      ['Claude', 'Anthropic assistant, strong on long documents.', '/ai/claude/'],
      ['Gemini', 'Google assistant inside Google apps.', '/ai/gemini/'],
    ],
    compare: [
      ['Tool', 'Free tier', 'Best at'],
      ['Notion AI', 'Notion Free with an AI trial', 'AI inside your notes and databases'],
      ['ChatGPT', 'Unlimited text chats, limited uploads and research', 'General assistant work'],
      ['Claude', 'Free tier with usage limits every 5 hours and every week', 'Long documents and editing'],
    ],
    free:
      'Free costs $0 per seat a month, but it does not include Notion AI: the plan lists a trial of it, not ongoing access. What Free does include is pages and databases with limited storage, basic forms and sites, Notion Calendar, and databases with subtasks and dependencies. If AI is the only reason you are paying attention to Notion, the free plan is not the plan that gives it to you.',
    paid:
      'Plus costs $10 per seat a month and adds custom forms and sites, charts, collaborative blocks and file uploads. It still lists a trial of Notion AI rather than ongoing AI access, so paying for Plus is not the same as paying for AI.',
    steps: [
      ['Start from the page you want help with', 'Open the note or database first, then ask. The AI works on what is in front of it.'],
      ['Ask for a summary before you ask for a draft', 'Summarising an existing page shows you whether it is reading the right context.'],
      ['Keep long work in one page', 'Splitting a task across pages loses the context the AI needs.'],
      ['Check the trial status', 'Notion Free and Plus both list a trial of Notion AI. Know when yours ends before you build a habit on it.'],
      ['Export anything you would hate to lose', 'Notion pages export to markdown and HTML. Keep a copy of the documents that matter.'],
    ],
    faqs: [
      ['Is Notion AI free?', 'Notion Free plan lists a trial of Notion AI, not ongoing access. The Plus plan at $10 per seat per month lists the same trial.'],
      ['What does Notion Free include?', 'Pages and databases with limited storage, basic forms and sites, Notion Calendar, and databases with subtasks, dependencies and custom properties.'],
      ['How much is Notion Plus?', '$10 per seat per month, adding custom forms and sites, charts, collaborative blocks and file uploads.'],
      ['Do I need Notion AI if I already use ChatGPT?', 'If your work lives in Notion, the advantage is context: the AI reads the page you are in. If you mostly want a general assistant, a standalone tool covers it.'],
      ['Does Notion AI work on the free plan after the trial?', 'Notion pricing page lists a trial on Free, so plan for AI access to end when the trial does. Check the vendor page for the current terms.'],
      ['What is the cheapest way to get AI inside a notes app?', 'Compare the trial terms across tools before paying. A free standalone assistant plus Notion Free covers a lot of the same ground.'],
    ],
    official: 'https://www.notion.com/',
    docs: 'https://www.notion.com/help',
    checked: '17 December 2026',
  },
  {
    slug: 'grammarly',
    vendor: 'Grammarly',
    charts: false,
    plans: [
      ['Free', '$0', 'Spelling and grammar fixes, tone detection, 100 AI prompts.'],
      ['Pro', '$12/mo', 'Full-sentence rewrites, tone adjustment, fluency, unlimited suggestions, plagiarism and AI detection, 2,000 AI prompts.'],
      ['Enterprise', 'quoted', 'Grammarly lists it separately for organisations.'],
    ],
    plansSource: 'https://www.grammarly.com/plans',
    name: 'Grammarly',
    tagline: 'Writing checker with a free plan, then Pro at $12 a month.',
    what:
      'Grammarly checks writing as you type, in a browser extension, in its own editor and in desktop apps. It marks spelling and grammar mistakes inline and explains the fix, so you accept or reject each one rather than pasting text into a separate window.',
    deep: [
      'The free plan is a corrector: spelling, grammar and a read on tone. Pro is a rewriter: it rewrites whole sentences, adjusts tone, and adds plagiarism and AI-generated-text detection. That difference is the whole pricing decision.',
      'The thing to watch is the trial. Grammarly Pro starts as a free trial that turns into a subscription, and the vendor page says it emails a reminder two days before the trial ends. If you only wanted one document checked, cancel before that email arrives.',
    ],
    fits: [
      ['Good fit', [
        'Anyone writing emails, applications or reports in English who wants mistakes caught as they type.',
        'People whose first language is not English and who want sentence-level rewrites, not just corrections.',
        'Teams that need a shared style and tone check across documents.',
      ]],
      ['Poor fit', [
        'Writers who want a blank page drafted for them. Grammarly improves your text; it is not a ghostwriter.',
        'Anyone who needs the free plan to rewrite sentences. Rewrites are the paid feature.',
        'Work in languages other than English, where the checking is weaker than the vendor implies.',
      ]],
    ],
    freeRows: [
      ['Spelling and grammar', 'included on Free'],
      ['Tone detection', 'included on Free'],
      ['AI prompts', '100 on Free'],
      ['Full-sentence rewrites', 'Pro only'],
      ['Plagiarism and AI-text detection', 'Pro only'],
      ['Unlimited suggestions', 'Pro only'],
    ],
    alts: [
      ['ChatGPT', 'Paste a draft and ask for a rewrite in your own voice.', '/ai/chatgpt/'],
      ['Claude', 'Strong on long documents and careful line edits.', '/ai/claude/'],
      ['Gemini', 'Google assistant, useful if your writing already lives in Google Docs.', '/ai/gemini/'],
    ],
    compare: [
      ['Tool', 'Free tier', 'Best at'],
      ['Grammarly', 'Spelling, grammar, tone, 100 AI prompts', 'Catching mistakes while you type'],
      ['ChatGPT', 'Unlimited text chats, limited uploads', 'Rewriting and drafting from a prompt'],
      ['Claude', 'Free tier with usage limits', 'Long documents and structural edits'],
    ],
    free:
      'Free costs $0 and covers spelling, grammar, tone detection and 100 AI prompts. It does not rewrite sentences and it does not include plagiarism or AI-text detection.',
    paid:
      'Pro costs $12 a month and adds full-sentence rewrites, tone adjustment, fluency rewrites, unlimited suggestions, plagiarism and AI-text detection, and 2,000 AI prompts. It starts as a trial that becomes a subscription, and Grammarly says it emails a reminder two days before the trial ends.',
    steps: [
      ['Install it where you write', 'The browser extension covers web forms and email; the desktop app covers local documents.'],
      ['Fix the free mistakes first', 'Accept the spelling and grammar suggestions before you look at style.'],
      ['Use tone detection before you send', 'It is the most useful free feature for email: it tells you how the message reads.'],
      ['Keep the trial dates in view', 'Pro is a trial that converts. Note the end date the day you start it.'],
      ['Do not accept every suggestion', 'A rewrite that changes your meaning is worse than a grammar slip. Read each one.'],
    ],
    faqs: [
      ['Is Grammarly free?', 'Yes. The Free plan costs $0 and covers spelling, grammar, tone detection and 100 AI prompts.'],
      ['What does Grammarly Pro add?', 'Pro costs $12 a month and adds full-sentence rewrites, tone adjustment, fluency rewrites, unlimited suggestions, plagiarism and AI-text detection, and 2,000 AI prompts.'],
      ['Does the free plan rewrite sentences?', 'No. Sentence rewrites are a Pro feature; Free corrects mistakes and reports tone.'],
      ['Is the Pro trial really free?', 'It starts at $0 and becomes a paid subscription. Grammarly says it emails a reminder two days before the trial ends, so cancel before that if you do not want it.'],
      ['Does Grammarly store what I write?', 'Grammarly own privacy policy governs this, and it differs between the free and paid products. Read it before pasting anything confidential.'],
      ['Is it worth paying if I already use ChatGPT?', 'If you want mistakes caught as you type, yes: that is a different job from asking a chat model to rewrite a draft.'],
    ],
    official: 'https://www.grammarly.com/',
    docs: 'https://support.grammarly.com/',
    checked: '17 December 2026',
  },
  {
    slug: 'suno',
    vendor: 'Suno',
    charts: false,
    plans: [
      ['Free', '$0', 'Free models, 50 song credits a day, standard features, upload up to 8 minutes of audio. No downloads, no commercial rights.'],
      ['Pro', '$8/mo billed yearly ($96/yr), $10 month to month', 'Best models, 2,500 credits a month, 20 downloads a month, commercial use rights, stem separation.'],
    ],
    plansSource: 'https://suno.com/pricing',
    name: 'Suno',
    tagline: 'Song generator: 50 free credits a day, commercial rights only on paid plans.',
    what:
      'Suno turns a text description into a song: vocals, instruments and structure. You write what you want, it generates a track, and you keep generating variations until one fits.',
    deep: [
      'The free plan is a real trial: 50 song credits a day, the free models, and uploads up to eight minutes of audio. What it withholds is the part people usually need next, which is downloads and commercial rights.',
      'That is the decision in one line: free is for hearing what Suno can do, Pro is for using a song anywhere that matters. Suno states commercial use rights start on paid plans.',
    ],
    fits: [
      ['Good fit', [
        'Creators who need background music or a short jingle and can work from a prompt.',
        'People experimenting with song ideas before taking them to a real producer.',
        'Anyone who wants to hear an idea fast, before spending studio time on it.',
      ]],
      ['Poor fit', [
        'Anyone who needs to publish or monetise the track on the free plan: downloads and commercial rights are paid features.',
        'Work that needs a specific artist voice or an exact arrangement. Prompted music approximates.',
        'Anyone who needs clean stems for a mixdown on Free: stem separation is a paid feature.',
      ]],
    ],
    freeRows: [
      ['Song credits', '50 per day'],
      ['Models', 'free models only'],
      ['Uploads', 'up to 8 minutes of audio'],
      ['Downloads', 'not included'],
      ['Commercial rights', 'not included'],
      ['Stem separation', 'not included'],
    ],
    alts: [
      ['ElevenLabs', 'Voice and audio generation rather than full songs.', '/ai/elevenlabs/'],
      ['ChatGPT', 'Can write lyrics, but does not generate the track.', '/ai/chatgpt/'],
    ],
    compare: [
      ['Tool', 'Free tier', 'Best at'],
      ['Suno', '50 song credits a day, no downloads or commercial rights', 'Full songs from a text prompt'],
      ['ElevenLabs', '10k credits a month', 'Voice, narration and audio'],
    ],
    free:
      'Free costs $0 and gives 50 song credits a day on the free models, with uploads up to eight minutes of audio. It does not include downloads, commercial rights, add-on credit purchases or stem separation.',
    paid:
      'Pro is $8 a month when billed yearly ($96 up front) or $10 month to month. It unlocks the best models, 2,500 credits a month, 20 downloads a month, commercial use rights and stem separation.',
    steps: [
      ['Describe the song, not the genre', 'Mood, tempo and what it is for beats a list of genre words.'],
      ['Generate several takes', 'The first result is rarely the one. Credits are the limit, so plan a few takes.'],
      ['Check the lyrics it wrote', 'Generated lyrics often carry odd lines. Read them before you use the track.'],
      ['Download only on a paid plan', 'Free cannot download, so decide before you build a project on a track.'],
      ['Keep the rights in mind', 'Commercial use starts on paid plans, according to Suno pricing page.'],
    ],
    faqs: [
      ['Is Suno free?', 'Yes. The Free plan costs $0 and gives 50 song credits a day on the free models, with uploads up to eight minutes of audio.'],
      ['Can I use free Suno songs commercially?', 'No. Suno lists commercial use rights as a paid-plan feature, not a free one.'],
      ['How much is Suno Pro?', '$8 a month billed yearly ($96 up front) or $10 month to month.'],
      ['Can I download songs on the free plan?', 'No. Downloads are listed as a paid feature; free has no monthly song downloads.'],
      ['What is a Suno credit?', 'Credits are what a generation costs. Free gives 50 a day, Pro gives 2,500 a month.'],
      ['Does Suno give me separate stems?', 'Stem separation is listed on the paid plan, not on Free.'],
    ],
    official: 'https://suno.com/',
    docs: 'https://help.suno.com/',
    checked: '17 December 2026',
  },
{
    slug: 'elevenlabs',
    vendor: 'ElevenLabs',
    charts: false,
    plans: [
      ['Free', '$0', '10,000 credits a month, 3 projects in Studio.'],
      ['Starter', '$6/mo monthly, $5/mo billed yearly ($60 a year)', '30,000 credits a month, 20 projects in Studio, commercial licence, instant voice cloning.'],
      ['Creator', '$22/mo monthly, $18.33/mo billed yearly ($220 a year)', '121,000 credits a month and more projects.'],
      ['Pro', '$99/mo monthly, $82.50/mo billed yearly ($990 a year)', '600,000 credits a month, for teams publishing regularly.'],
    ],
    plansSource: 'https://elevenlabs.io/pricing',
    name: 'ElevenLabs',
    tagline: 'Voice generation: 10,000 free credits a month, then Starter at $6 a month billed monthly or $5 billed yearly.',
    what:
      'ElevenLabs generates speech from text and clones voices from samples. You paste text, pick a voice, and get an audio file; the same account also handles dubbing and longer studio projects.',
    deep: [
      'The free plan is a monthly allowance rather than a daily one: 10,000 credits a month and three projects in the Studio. For short narration that is enough to test the quality properly before paying.',
      'The paid tiers mostly buy credits, and the billing period changes the price on every one of them: Starter is $6 a month billed monthly or $5 a month billed yearly, Creator is $22 or $18.33, Pro is $99 or $82.50. ElevenLabs also runs a first-month discount on Starter and Creator; treat it as a promotion, not the price, because it applies to one month only. If your use is a few minutes of audio a month, the free allowance usually covers it.',
    ],
    fits: [
      ['Good fit', [
        'Creators who need narration for a video, a course or a podcast intro.',
        'Developers who want an API that turns text into audio.',
        'Anyone testing voice quality before committing to a paid tier.',
      ]],
      ['Poor fit', [
        'Anyone who needs unlimited audio on a free plan: credits are capped monthly.',
        'Work where a cloned voice must be legally cleared. Get permission from the person whose voice you clone.',
        'Languages and accents outside what the vendor supports well. Test one clip before you build on it.',
      ]],
    ],
    freeRows: [
      ['Credits', '10,000 per month'],
      ['Studio projects', '3'],
      ['Voice generation', 'included'],
    ],
    alts: [
      ['Suno', 'Generates full songs rather than speech.', '/ai/suno/'],
      ['ChatGPT', 'Writes the script, not the audio.', '/ai/chatgpt/'],
    ],
    compare: [
      ['Tool', 'Free tier', 'Best at'],
      ['ElevenLabs', '10,000 credits a month, 3 Studio projects', 'Speech and voice cloning'],
      ['Suno', '50 song credits a day, no monthly downloads included', 'Songs from a text prompt'],
    ],
    free:
      'Free costs $0 and gives 10,000 credits a month with three projects in Studio.',
    paid:
      'Starter is $6 a month billed monthly or $5 a month billed yearly with 30,000 credits. Creator is $22 or $18.33 with 121,000 credits, and Pro is $99 or $82.50 with 600,000.',
    steps: [
      ['Start with one short paragraph', 'A single paragraph tells you whether the voice suits your material.'],
      ['Pick the voice before the text', 'The same script reads very differently across voices; choose first, then paste.'],
      ['Check the pronunciation of names', 'Names and numbers are where generated speech slips. Listen for them.'],
      ['Keep an eye on credits', 'Credits are spent per generation, not per download. Regenerating costs again.'],
      ['Clear rights before cloning a voice', 'A cloned voice needs the speaker permission. Get it in writing.'],
    ],
    faqs: [
      ['Is ElevenLabs free?', 'Yes. The Free plan gives 10,000 credits a month and three Studio projects at $0.'],
      ['How much does ElevenLabs cost after free?', 'Starter is $6 a month billed monthly or $5 a month billed yearly with 30,000 credits. Creator is $22 or $18.33, and Pro is $99 or $82.50.'],
      ['What is a credit?', 'Credits are what a generation costs. The free plan refills 10,000 a month.'],
      ['Can I clone my own voice?', 'Voice cloning is part of the product; the vendor terms require the speaker permission. Read them before cloning anyone.'],
      ['Does it work for long narration?', 'It can, but credits decide how much you can generate each month. Estimate minutes before committing.'],
      ['What is the difference between Starter and Creator?', 'Mostly credits: 30,000 a month on Starter against 121,000 on Creator, plus more projects. Both are cheaper billed yearly.'],
    ],
    official: 'https://elevenlabs.io/',
    docs: 'https://elevenlabs.io/docs',
    checked: '18 December 2026',
  },
  {
    slug: 'gamma',
    vendor: 'Gamma',
    charts: false,
    plans: [
      ['Free', '$0', '400 credits at signup, then the free feature set Gamma lists on its pricing page.'],
      ['Plus', '$9/mo billed annually ($108/yr)', '1,500 monthly credits.'],
      ['Pro', '$18/mo billed annually ($216/yr)', '4,000 monthly credits.'],
      ['Business', '$90/mo billed annually ($1,080/yr)', '20,000 monthly credits.'],
    ],
    plansSource: 'https://gamma.app/pricing',
    name: 'Gamma',
    tagline: 'Presentations and documents from a prompt: 400 free credits, then $9 a month.',
    what:
      'Gamma builds a presentation, document or webpage from a prompt or an uploaded file. You describe the deck, it produces slides with layouts and text, and you edit them in the browser rather than in PowerPoint.',
    deep: [
      'The free plan is a starter allowance rather than a monthly one: 400 credits at signup, and Gamma does not print a monthly refill for it. Everything above that is a monthly credit allowance, from 1,500 on Plus to 20,000 on Business.',
      'Gamma says a credit does not map to one action: how many credits a generation costs depends on what you are doing, which model is used, and how long the output is. That means you cannot convert credits into a slide count before you start, so test on the free allowance first.',
    ],
    fits: [
      ['Good fit', [
        'Anyone who needs a decent deck in a hurry and will edit rather than design from scratch.',
        'Turning a document or notes into slides without rebuilding the layout by hand.',
        'People who present in a browser and do not want a desktop app.',
      ]],
      ['Poor fit', [
        'Design work that needs pixel control. Gamma picks the layout; you adjust within it.',
        'Offline presenting or a strict corporate template that must be followed exactly.',
        'Anyone who needs a predictable credits-per-slide figure before buying. Gamma does not publish one.',
      ]],
    ],
    freeRows: [
      ['Credits at signup', '400'],
      ['Monthly credit refill on Free', 'not listed on the pricing page'],
      ['Presentations, documents, webpages', 'included'],
      ['Monthly credits on paid plans', '1,500 / 4,000 / 20,000'],
    ],
    alts: [
      ['Canva', 'Template-first design with a free plan and a large template library.', '/ai/canva/'],
      ['ChatGPT', 'Can write the outline, but does not lay out slides.', '/ai/chatgpt/'],
    ],
    compare: [
      ['Tool', 'Free tier', 'Best at'],
      ['Gamma', '400 credits at signup', 'Deck from a prompt, edited in the browser'],
      ['Canva', '1.6M+ templates, 4.7M+ elements, limited AI', 'Design control with templates'],
    ],
    free:
      'Free costs $0 and includes 400 credits at signup. Gamma does not print a monthly credit refill for the free plan on its pricing page, so treat it as a starter allowance.',
    paid:
      'Plus is $9 a month billed annually ($108 up front) with 1,500 monthly credits, Pro is $18 a month billed annually ($216) with 4,000, and Business is $90 a month billed annually ($1,080) with 20,000.',
    steps: [
      ['Start from the prompt, not a blank deck', 'Give the topic, the audience and the number of slides in one line.'],
      ['Upload the source document', 'If you already have notes, upload them so Gamma works from your material instead of inventing it.'],
      ['Fix the structure before the styling', 'Reorder and cut slides first; restyling later is cheap, restructuring after styling is not.'],
      ['Watch the credits', 'Gamma says cost per generation varies, so a few big runs can spend more than many small ones.'],
      ['Export when the deck is final', 'Export to PowerPoint or PDF only once the content is settled.'],
    ],
    faqs: [
      ['Is Gamma free?', 'Yes. The Free plan costs $0 and gives 400 credits at signup.'],
      ['How much is Gamma after free?', 'Plus is $9 a month billed annually ($108 a year), Pro $18 a month ($216), Business $90 a month ($1,080).'],
      ['What is a Gamma credit?', 'Credits pay for AI features. Gamma says the number an action uses varies with the task, the model and the length of the output, so there is no fixed credits-per-slide number.'],
      ['Do free credits refill monthly?', 'Gamma pricing page lists 400 credits at signup for Free and monthly allowances only on the paid plans. Do not assume a monthly refill.'],
      ['Can I export to PowerPoint?', 'Yes, Gamma exports decks; the pricing page lists export among the plan features.'],
      ['Is Gamma good for a strict brand template?', 'Only if you can rebuild the template inside Gamma. For exact brand control, a design tool with a fixed template is a better fit.'],
    ],
    official: 'https://gamma.app/',
    docs: 'https://help.gamma.app/',
    checked: '17 December 2026',
  },
{
    slug: 'runway',
    vendor: 'Runway',
    charts: false,
    plans: [
      ['Free', '$0', '125 one-time credits to explore the AI tools.'],
      ['Standard', '$15/mo monthly, $12/mo billed yearly', '625 credits a month, which Runway converts to roughly 52 to 104 seconds of video depending on the model, or about 78 images at 1080p.'],
      ['Pro', '$35/mo monthly, $28/mo billed yearly', '2,250 credits a month, with top-up credits available.'],
      ['Max', '$95/mo monthly, $76/mo billed yearly', '9,500 credits a month for heavy solo use.'],
    ],
    plansSource: 'https://runwayml.com/pricing',
    name: 'Runway',
    tagline: 'AI video generation: 125 free one-time credits, then $15 a month billed monthly or $12 billed yearly.',
    what:
      'Runway generates and edits video with AI models. You prompt a shot or bring footage in, and the tools handle generation, inpainting, background removal and similar edits without a traditional timeline.',
    deep: [
      'Runway prices in credits and publishes the conversion, which is unusually useful: 625 credits a month equals roughly 52 to 104 seconds of video depending on the model, or about 78 images at 1080p. That is enough to plan a project before you pay.',
      'The free plan is a one-time allowance, not a monthly one: 125 credits to try the tools. If you are testing whether AI video suits your work, that is the budget, and it does not refill.',
    ],
    fits: [
      ['Good fit', [
        'Creators who need short AI-generated shots rather than a full edit suite.',
        'People testing AI video before committing to a monthly plan: the credit conversion makes the maths visible.',
        'Editors who want to fix one shot (remove an object, extend a frame) without reshooting.',
      ]],
      ['Poor fit', [
        'Long-form video. Credits convert to seconds, and the seconds add up fast.',
        'Anyone who needs a free monthly allowance: the free credits are one-time.',
        'Work that needs frame-accurate traditional editing as the primary tool.',
      ]],
    ],
    freeRows: [
      ['Credits', '125 one-time'],
      ['Monthly refill on Free', 'none listed'],
      ['Video per 625 credits', 'about 52 to 104 seconds, depending on the model'],
      ['Images per 625 credits', 'about 78 at 1080p'],
    ],
    alts: [
      ['Descript', 'Editing and transcription for video you already shot.'],
      ['Canva', 'Simple video assembly with templates.', '/ai/canva/'],
    ],
    compare: [
      ['Tool', 'Free tier', 'Best at'],
      ['Runway', '125 one-time credits', 'AI-generated and repaired shots'],
      ['Descript', 'Free to start, paid from $16/mo', 'Editing footage you already have'],
      ['Canva', 'Free templates and elements', 'Simple social video from templates'],
    ],
    free:
      'Free costs $0 and gives 125 one-time credits to explore the tools. There is no monthly refill on the free plan.',
    paid:
      'The yearly price is 20% below the monthly one on every paid tier: Standard is $15 a month billed monthly or $12 billed yearly with 625 credits, Pro is $35 or $28 with 2,250, Max is $95 or $76 with 9,500. Runway publishes the conversion, so 625 credits is roughly 52 to 104 seconds of video depending on the model.',
    steps: [
      ['Convert credits to seconds first', 'Decide how many seconds of video you need, then check what that costs in credits before you generate.'],
      ['Test on the free 125 credits', 'One short shot tells you whether the model suits your footage.'],
      ['Generate short, then extend', 'Short generations are cheaper to throw away than long ones.'],
      ['Use it for repairs, not whole edits', 'Removing an object or extending a frame is where AI video earns its place in a normal edit.'],
      ['Top up only when you know the rate', 'Top-up credits exist on paid plans; buy them after you know your credits-per-second rate.'],
    ],
    faqs: [
      ['Is Runway free?', 'Yes, there is a free plan with 125 one-time credits to explore the tools.'],
      ['How much is Runway after free?', 'Standard is $15 a month billed monthly or $12 billed yearly with 625 credits. Pro is $35 or $28 with 2,250 credits, and Max is $95 or $76 with 9,500.'],
      ['How many seconds of video do I get?', 'Runway publishes the conversion: 625 credits is roughly 52 to 104 seconds of video depending on the model, or about 78 images at 1080p.'],
      ['Do the free credits refill?', 'No. The free plan lists 125 one-time credits, not a monthly allowance.'],
      ['Can I buy more credits?', 'Top-up credits are listed on the paid plans.'],
      ['Is it good for a full video edit?', 'It is built around AI generation and repair of shots. For editing footage you already have, a normal editor is the better tool.'],
    ],
    official: 'https://runwayml.com/',
    docs: 'https://help.runwayml.com/hc/en-us/articles/15124877443219-How-do-credits-work',
    checked: '18 December 2026',
  },
  {
    slug: 'fireflies',
    vendor: 'Fireflies.ai',
    charts: false,
    plans: [
      ['Free', '$0', 'Free forever: unlimited transcription, limited AI summaries, 400 minutes of storage per team, 20 AI credits.'],
      ['Pro', '$10/seat/mo billed annually, $18 billed monthly', 'Unlimited transcription and AI summaries, 8,000 minutes of storage per seat, 20 AI credits, video recording, downloads, assistants and integrations.'],
      ['Business', '$19/seat/mo billed annually, $29 billed monthly', 'Unlimited storage, 30 AI credits, multi-language mode, conversation intelligence and team analytics.'],
      ['Enterprise', '$39/seat/mo, annual only', '50 AI credits, SSO and SCIM, audit logs and HIPAA-ready options.'],
    ],
    plansSource: 'https://fireflies.ai/pricing',
    name: 'Fireflies.ai',
    tagline: 'Meeting notes and transcripts: free forever with 20 AI credits, then $10 a seat.',
    what:
      'Fireflies joins your meetings, records them, and turns them into transcripts and summaries with action items. It works across the usual meeting tools and keeps a searchable archive of past calls.',
    deep: [
      'The free plan is not a trial: Fireflies labels it free forever. What it limits is storage and AI credits, with 400 minutes of storage per team and 20 AI credits, while transcription itself stays unlimited.',
      'The pricing is per seat, and the annual and monthly prices differ: Pro is $10 a seat a month billed annually or $18 billed monthly, Business is $19 or $29. On a five-person team that gap is worth checking before you pick a billing period.',
    ],
    fits: [
      ['Good fit', [
        'Teams that sit in a lot of calls and want a searchable transcript archive.',
        'Anyone who needs summaries and action items without writing notes during the meeting.',
        'Small teams where one person can own the account and share transcripts.',
      ]],
      ['Poor fit', [
        'Anyone who needs unlimited storage on a free plan: Free lists 400 minutes per team.',
        'Meetings where recording needs explicit consent from every participant and nobody will ask.',
        'Solo users who record rarely: the free allowance may already cover it, so paying per seat is wasted.',
      ]],
    ],
    freeRows: [
      ['Price', '$0, free forever'],
      ['Transcription', 'unlimited'],
      ['AI summaries', 'limited on Free'],
      ['Storage', '400 minutes per team'],
      ['AI credits', '20'],
    ],
    alts: [
      ['Otter.ai', 'Meeting transcription with a monthly minute allowance.'],
      ['Descript', 'Editing recorded audio and video by transcript.'],
    ],
    compare: [
      ['Tool', 'Free tier', 'Best at'],
      ['Fireflies.ai', 'Free forever: unlimited transcription, 400 mins storage, 20 AI credits', 'Meeting transcripts and summaries'],
      ['Otter.ai', '300 monthly transcription minutes', 'Transcription with a minutes allowance'],
      ['Descript', 'Free to start', 'Editing recordings by their transcript'],
    ],
    free:
      'Free costs $0 and Fireflies calls it free forever. It includes unlimited transcription, limited AI summaries, 400 minutes of storage per team and 20 AI credits.',
    paid:
      'Pro is $10 per seat a month billed annually, or $18 billed monthly, with unlimited transcription and AI summaries, 8,000 minutes of storage per seat and 20 AI credits. Business is $19 or $29 depending on billing, with unlimited storage and 30 AI credits. Enterprise is $39 a seat a month on annual billing only.',
    steps: [
      ['Connect the calendar first', 'Fireflies joins calls from your calendar, so the calendar connection is the first step, not the last.'],
      ['Tell the room it is recording', 'A recording nobody agreed to is a problem you cannot fix later.'],
      ['Read the summary, then the transcript', 'Summaries are generated; when a decision matters, check the transcript line.'],
      ['Use search across calls', 'The archive is the real value: searching past calls for a name or a number.'],
      ['Watch storage, not just credits', 'Free caps storage at 400 minutes per team, so an old recording can push you to a paid seat before credits do.'],
    ],
    faqs: [
      ['Is Fireflies.ai free?', 'Yes. The Free plan costs $0 and Fireflies describes it as free forever, with unlimited transcription, 400 minutes of storage per team and 20 AI credits.'],
      ['How much is Fireflies Pro?', '$10 per seat a month billed annually, or $18 per seat a month billed monthly.'],
      ['How much is Fireflies Business?', '$19 per seat a month billed annually, or $29 billed monthly.'],
      ['Is the free plan a trial?', 'No. Fireflies labels it free forever, unlike a time-limited trial.'],
      ['What is an AI credit?', 'Credits pay for the AI features Fireflies runs on your meetings. Free and Pro include 20, Business 30, Enterprise 50.'],
      ['Does it record without telling people?', 'Fireflies has a visible participant in the call. Whether a recording is allowed depends on your local rules and the other participants, so ask.'],
    ],
    official: 'https://fireflies.ai/',
    docs: 'https://guide.fireflies.ai/',
    checked: '17 December 2026',
  },
  {
    slug: 'lovable',
    vendor: 'Lovable',
    charts: false,
    plans: [
      ['Free', '$0', 'Free grants of credits, no credit card needed.'],
      ['Pro', '$25/mo', '100 monthly Pro credits plus everything in Free.'],
      ['Business', '$50/mo', '100 Business credits plus everything in Free.'],
    ],
    plansSource: 'https://lovable.dev/pricing',
    name: 'Lovable',
    tagline: 'Build apps from a prompt: free credits to start, Pro at $25 a month.',
    what:
      'Lovable builds a working web app from a description. You describe what you want, it generates the app and the database, and you keep changing it by talking to it rather than by editing files.',
    deep: [
      'Lovable prices in credits, and its pricing page is unusually honest about what that means: a credit is not worth the same on every plan, and how fast an action spends credits depends on the plan and the feature. So there is no clean credits-to-apps conversion to plan with.',
      'The free plan gives you credits to build with and asks for no card. Pro is $25 a month with 100 Pro credits, Business is $50 a month with 100 Business credits.',
    ],
    fits: [
      ['Good fit', [
        'People with an app idea who do not want to set up a project, a database and a deploy pipeline by hand.',
        'Prototyping an internal tool fast, then deciding whether to rebuild it properly.',
        'Founders who need something clickable to show before hiring a developer.',
      ]],
      ['Poor fit', [
        'Production systems with strict uptime, audit or data-residency requirements.',
        'Anyone who needs a predictable cost per app: credits do not convert to a fixed number of builds.',
        'Teams that need to own and review every line of code in a normal repository workflow.',
      ]],
    ],
    freeRows: [
      ['Price', '$0, no credit card'],
      ['Credits', 'free grants at signup'],
      ['Building apps', 'included on Free'],
      ['Monthly credits on paid plans', '100 on Pro and 100 on Business'],
    ],
    alts: [
      ['Gamma', 'Documents and decks from a prompt, not apps.', '/ai/gamma/'],
      ['ChatGPT', 'Writes code you then run yourself.', '/ai/chatgpt/'],
    ],
    compare: [
      ['Tool', 'Free tier', 'Best at'],
      ['Lovable', 'Free credits, no card', 'A working app from a description'],
      ['Gamma', '400 credits at signup', 'Decks and documents from a prompt'],
    ],
    free:
      'Free costs $0 and needs no credit card. Lovable gives free grants of credits to build with.',
    paid:
      'Pro is $25 a month with 100 Pro credits and Business is $50 a month with 100 Business credits. Lovable notes that a credit is not worth the same across plans and that consumption varies by feature.',
    steps: [
      ['Describe the app in one paragraph', 'Who uses it, what it does, and the one thing it must get right.'],
      ['Get it running before adding features', 'A working first version is easier to steer than a perfect plan.'],
      ['Add the database when you need it', 'Start without one if the app can; add it when the first real record has to persist.'],
      ['Watch credits, not features', 'Credits are the limit. Lovable says consumption depends on the plan and the feature, so check the balance as you build.'],
      ['Export before you depend on it', 'Keep a copy of the code so a plan change cannot strand the project.'],
    ],
    faqs: [
      ['Is Lovable free?', 'Yes. The Free plan costs $0 and needs no credit card; it gives free grants of credits.'],
      ['How much is Lovable Pro?', '$25 a month with 100 Pro credits.'],
      ['What does a credit buy?', 'Credits measure usage across the workspace: building apps, running deployed apps and AI features. Lovable says a credit is not necessarily worth the same on different plans.'],
      ['Can I deploy what I build?', 'Lovable lists deployed apps among what credits pay for, so running an app is part of the usage model rather than free hosting.'],
      ['Is it good for production apps?', 'It is strongest for prototypes and internal tools. For production, plan for a proper repository, tests and monitoring.'],
      ['Do I own the code?', 'Check Lovable terms for ownership and export. The pricing page does not settle it, so read the terms before you build something you need to keep.'],
    ],
    official: 'https://lovable.dev/',
    docs: 'https://docs.lovable.dev/',
    checked: '17 December 2026',
  },
  {
    slug: 'otter',
    vendor: 'Otter.ai',
    charts: false,
    plans: [
      ['Basic', '$0', '300 monthly transcription minutes, 3 lifetime file imports, live transcription, speaker identification, AI chat across meetings.'],
      ['Pro', '$16.99/user/mo monthly, $8.49/user/mo annual', '1,200 in-app recording minutes, 10 monthly file imports, up to 90 minutes per meeting, unlimited storage.'],
      ['Business', '$30/user/mo monthly, $24/user/mo annual', 'Unlimited meetings and recordings, unlimited imports, up to 4 hours per meeting, admin features.'],
      ['Enterprise', 'custom pricing', 'Custom AI workflows, sales notetaker, custom CRM and dialer integrations.'],
    ],
    plansSource: 'https://otter.ai/pricing',
    name: 'Otter.ai',
    tagline: 'Meeting transcription: 300 free minutes a month, then $8.49 a user on annual billing.',
    what:
      'Otter records meetings, transcribes them live and keeps a searchable archive. It joins Zoom, Teams and Google Meet calls, identifies who spoke, and lets you chat with the transcript afterwards.',
    deep: [
      'The free plan is a monthly allowance rather than a trial: 300 transcription minutes every month, plus three file imports for the lifetime of the account. For a few calls a month that is a real working allowance, not a demo.',
      'The annual and monthly prices differ by about half on Pro: $16.99 a user a month if you pay monthly, $8.49 if you pay annually. Business is $30 or $24 on the same basis. Per seat, that gap is the decision.',
    ],
    fits: [
      ['Good fit', [
        'People who take a handful of meetings a month and want a searchable transcript afterwards.',
        'Teams that need to check who said what, rather than rely on a summary.',
        'Anyone who wants a monthly free allowance rather than a one-time trial.',
      ]],
      ['Poor fit', [
        'Heavy meeting schedules on a free plan: 300 minutes a month runs out in about five hours of calls.',
        'Meetings where recording needs consent from every participant and nobody will ask.',
        'Work that needs offline transcription of large media libraries: imports are capped.',
      ]],
    ],
    freeRows: [
      ['Transcription minutes', '300 per month'],
      ['File imports', '3 for the lifetime of the account'],
      ['Live transcription and speaker identification', 'included'],
      ['AI chat across meetings', 'included'],
      ['In-app recording minutes', 'Pro feature'],
    ],
    alts: [
      ['Fireflies.ai', 'Free forever with unlimited transcription and 20 AI credits.', '/ai/fireflies/'],
      ['Descript', 'Editing recordings by their transcript.'],
      ['ChatGPT', 'Summarises a transcript you paste in, without joining the call.', '/ai/chatgpt/'],
    ],
    compare: [
      ['Tool', 'Free tier', 'Best at'],
      ['Otter.ai', '300 monthly transcription minutes', 'Transcription with a monthly allowance'],
      ['Fireflies.ai', 'Free forever, unlimited transcription, 400 mins storage', 'Meeting archive with unlimited transcription'],
      ['Descript', 'Free to start', 'Editing recordings by their transcript'],
    ],
    free:
      'Basic costs $0 and includes 300 monthly transcription minutes, three lifetime file imports, live transcription, speaker identification and AI chat across meetings.',
    paid:
      'Pro is $16.99 a user a month billed monthly, or $8.49 billed annually, with 1,200 in-app recording minutes and unlimited storage. Business is $30 or $24 a user a month on the same basis, with unlimited meetings and imports.',
    steps: [
      ['Connect the calendar', 'Otter joins calls from your calendar, so set that up before the first meeting.'],
      ['Say who is in the room', 'Speaker identification improves when participants join from their own accounts rather than one shared laptop.'],
      ['Use search across transcripts', 'The archive is the point: search a name or a decision across months of calls.'],
      ['Watch the monthly minutes', 'Free resets monthly, but 300 minutes is roughly five hours of calls.'],
      ['Pick the billing period deliberately', 'Annual is about half the monthly price on Pro. If you are unsure, start monthly and switch.'],
    ],
    faqs: [
      ['Is Otter.ai free?', 'Yes. The Basic plan costs $0 and includes 300 monthly transcription minutes and three lifetime file imports.'],
      ['How much is Otter Pro?', '$16.99 per user a month billed monthly, or $8.49 per user a month billed annually.'],
      ['How much is Otter Business?', '$30 per user a month billed monthly, or $24 per user a month billed annually.'],
      ['What happens when the 300 free minutes run out?', 'The allowance is monthly, so it resets the following month. Within a month, further transcription needs a paid plan.'],
      ['Does Otter record without telling people?', 'Otter joins as a visible participant. Whether recording is allowed depends on your local rules and the other participants, so ask.'],
      ['Is annual really cheaper?', 'On Pro, annual is $8.49 a user a month against $16.99 monthly, which Otter advertises as about half price.'],
    ],
    official: 'https://otter.ai/',
    docs: 'https://otter.ai/help',
    checked: '17 December 2026',
  },
  {
    slug: 'bolt',
    vendor: 'Bolt',
    charts: false,
    plans: [
      ['Free', '$0', 'Free forever, no card: 1M tokens a month with daily limits.'],
      ['Pro', '$25/mo billed monthly', 'Starts at 10M tokens a month, unused tokens roll over, your own domain.'],
    ],
    plansSource: 'https://bolt.new/pricing',
    name: 'Bolt',
    tagline: 'Apps from a prompt in the browser: free with 1M tokens a month, then $25.',
    what:
      'Bolt builds a working web app from a description, in the browser. You describe what you want, it writes the app, and you keep changing it by asking for changes rather than editing files by hand.',
    deep: [
      'The free plan is a monthly token allowance rather than a trial: 1M tokens a month with daily limits, no card. That is enough to find out whether the way it works suits you.',
      'Pro is $25 a month billed monthly, starts at 10M tokens, carries unused tokens into the next month and lets you put the app on your own domain. The token allowance, not the feature list, is what you are buying.',
    ],
    fits: [
      ['Good fit', [
        'Getting a working prototype in front of someone the same day.',
        'Small internal tools that would take longer to set up than to describe.',
        'People who can read code but do not want to scaffold a project.',
      ]],
      ['Poor fit', [
        'Production systems with strict uptime, audit or data-residency needs.',
        'Anyone who needs a predictable cost per app: tokens are consumed per change, not per project.',
        'Large existing codebases with their own build, test and review process.',
      ]],
    ],
    freeRows: [
      ['Price', '$0, no card'],
      ['Tokens', '1M per month'],
      ['Daily limits', 'apply on Free'],
      ['Own domain', 'Pro feature'],
    ],
    alts: [
      ['Lovable', 'Similar prompt-to-app workflow, free credits to start.', '/ai/lovable/'],
      ['Gamma', 'Decks and documents rather than apps.', '/ai/gamma/'],
      ['ChatGPT', 'Writes code you then run and host yourself.', '/ai/chatgpt/'],
    ],
    compare: [
      ['Tool', 'Free tier', 'Best at'],
      ['Bolt', 'Free forever, 1M tokens a month', 'A working app from a description'],
      ['Lovable', 'Free credits, no card', 'Same idea, credit-based pricing'],
    ],
    free:
      'Free costs $0 and needs no card: 1M tokens a month with daily limits.',
    paid:
      'Pro is $25 a month billed monthly, starting at 10M tokens a month, with unused tokens rolling over and your own domain included.',
    steps: [
      ['Describe the app in one paragraph', 'Who uses it, what it does, and the one thing it must get right.'],
      ['Get a working version first', 'A running first version is easier to steer than a detailed plan.'],
      ['Ask for one change at a time', 'Bundled changes are harder to review and harder to undo.'],
      ['Watch the tokens', 'Each change spends tokens. A long back-and-forth on one screen can cost more than the first build.'],
      ['Take the code out before you depend on it', 'Keep a copy in your own repository so the project is not tied to the plan.'],
    ],
    faqs: [
      ['Is Bolt free?', 'Yes. The Free plan costs $0, needs no card and gives 1M tokens a month with daily limits.'],
      ['How much is Bolt Pro?', '$25 a month billed monthly, starting at 10M tokens a month.'],
      ['What is a token?', 'Tokens are what Bolt charges for building and changing the app. Free gives 1M a month, Pro starts at 10M.'],
      ['Do unused tokens carry over?', 'Bolt lists rollover for unused tokens on the paid plan, not on Free.'],
      ['Can I use my own domain?', 'Yes, on the paid plan. Bolt lists your own domain as a Pro feature.'],
      ['Is it good for production apps?', 'It is strongest for prototypes and small tools. For production, plan for a repository, tests and monitoring.'],
    ],
    official: 'https://bolt.new/',
    docs: 'https://support.bolt.new/',
    checked: '17 December 2026',
  },
  {
    slug: 'heygen',
    vendor: 'HeyGen',
    charts: false,
    plans: [
      ['Free', '$0/mo', '3 videos a month, watermarked, up to 1 minute each.'],
      ['Creator', '$29/mo', '600 credits, credits roll over one month.'],
      ['Pro', '$49/mo', '1,000 credits, videos up to 30 minutes each.'],
    ],
    plansSource: 'https://www.heygen.com/pricing',
    name: 'HeyGen',
    tagline: 'Avatar videos: 3 free watermarked videos a month, then $29.',
    what:
      'HeyGen makes videos with an AI avatar speaking a script you write. You pick an avatar and a voice, paste the script, and it renders a video with lip sync.',
    deep: [
      'The free plan is small and clearly labelled: 3 videos a month, watermarked, up to 1 minute each. It is enough to see whether the avatar quality works for you, not enough to publish.',
      'Creator is $29 a month with 600 credits that roll over one month, and Pro is $49 a month with 1,000 credits and a 30-minute cap per video. The jump from 1 minute to 30 minutes per video is the real difference between Free and paid.',
    ],
    fits: [
      ['Good fit', [
        'Short social videos where a presenter is needed and a shoot is not practical.',
        'Translating one script into several languages with the same avatar.',
        'Testing whether an avatar reads well enough for your audience before paying.',
      ]],
      ['Poor fit', [
        'Publishing on the free plan: free videos are watermarked and capped at a minute.',
        'Long-form content: the 30-minute cap only arrives on Pro.',
        'Anything needing a real person on camera, or a likeness of someone who has not consented.',
      ]],
    ],
    freeRows: [
      ['Videos', '3 per month'],
      ['Watermark', 'yes on Free'],
      ['Length per video', 'up to 1 minute'],
      ['Credits', 'paid plans only'],
    ],
    alts: [
      ['Synthesia', '500 free credits a month, 3-minute videos, no watermark mentioned on Basic.'],
      ['Runway', 'Generated video from prompts, no avatar presenter.', '/ai/runway/'],
      ['ElevenLabs', 'Voice only, for narrating your own footage.', '/ai/elevenlabs/'],
    ],
    compare: [
      ['Tool', 'Free tier', 'Best at'],
      ['HeyGen', '3 watermarked videos a month, 1 minute each', 'Short avatar videos'],
      ['Synthesia', '500 credits a month, 3-minute videos', 'Scripted training and explainer video'],
    ],
    free:
      'Free costs $0 a month and gives 3 videos, watermarked, up to 1 minute each.',
    paid:
      'Creator is $29 a month with 600 credits that roll over one month. Pro is $49 a month with 1,000 credits and videos up to 30 minutes each.',
    steps: [
      ['Test one minute first', 'The free plan caps at a minute for a reason: it shows whether the avatar suits you.'],
      ['Write for speech, not for reading', 'Short sentences and no parentheticals. The avatar reads what you write.'],
      ['Check the lip sync on names', 'Names and numbers are where avatar video looks wrong first.'],
      ['Keep the script in your own file', 'Re-rendering is cheap in time but not in credits, so keep the source text safe.'],
      ['Budget credits per finished video', 'Credits are spent on renders, not on edits to the script.'],
    ],
    faqs: [
      ['Is HeyGen free?', 'Yes. The Free plan costs $0 and gives 3 videos a month, watermarked and up to 1 minute each.'],
      ['How much is HeyGen Creator?', '$29 a month with 600 credits that roll over one month.'],
      ['How much is HeyGen Pro?', '$49 a month with 1,000 credits and videos up to 30 minutes each.'],
      ['Are free videos watermarked?', 'Yes. HeyGen lists the free plan as watermarked.'],
      ['Can I make a 30-minute video?', 'That cap is on Pro. Free is one minute and Creator is below Pro, so check the per-plan limit before you plan a long video.'],
      ['Is an avatar video convincing?', 'For short social clips it can be. For trust-critical messages, a real person on camera is still the safer choice.'],
    ],
    official: 'https://www.heygen.com/',
    docs: 'https://help.heygen.com/',
    checked: '17 December 2026',
  },
{
    slug: 'descript',
    vendor: 'Descript',
    charts: false,
    plans: [
      ['Free', '$0', '60 media minutes a month, 100 AI credits granted once, 720p export with a watermark.'],
      ['Hobbyist', '$24/mo monthly, $16/mo annual', '10 media hours a month, 400 AI credits a month, watermark-free 1080p export.'],
      ['Creator', '$35/mo monthly, $24/mo annual', '30 media hours, 800 AI credits, 4k export, full Underlord, stock library, top-ups.'],
      ['Business', '$65/mo monthly, $50/mo annual', '40 media hours, 1,500 AI credits, Brand Studio, translation and dubbing, custom avatars, priority support.'],
      ['Enterprise', 'custom pricing', 'AI credits and media hours sized to the team, SSO and procurement terms.'],
    ],
    plansSource: 'https://www.descript.com/pricing',
    name: 'Descript',
    tagline: 'Edit video and podcasts by editing the transcript: 60 free minutes a month, then $24 billed monthly or $16 billed annually.',
    what:
      'Descript transcribes a recording and turns the transcript into the editing surface: you delete a sentence in the text and the media cuts there. Screen recording, Studio Sound cleanup, filler-word removal, captions and Underlord, its AI co-editor, sit in the same app.',
    deep: [
      'Free is a monthly allowance, not a trial: 60 media minutes (one hour) a month, 100 AI credits granted once, 720p export with a watermark, and unlimited projects. Media minutes count uploaded media and media recorded in Descript, whether or not it is transcribed.',
      'Paid plans sell two separate things, media hours and AI credits, and they run out independently. Hobbyist is $24 a month billed monthly or $16 billed annually with 10 media hours and 400 credits; Creator is $35 or $24 with 30 hours, 800 credits and 4k export; Business is $65 or $50 with 40 hours, 1,500 credits, Brand Studio and dubbing. AI credits are what Underlord, Studio Sound and the generated media features spend, so a heavy AI month can empty the credits while media hours remain.',
    ],
    fits: [
      ['Good fit', [
        'Podcast and interview editing, where the words are the timeline.',
        'Turning one long recording into clips, captions and a transcript without a second tool.',
        'People who think in text and find a timeline fiddly.',
      ]],
      ['Poor fit', [
        'Publishing from the free plan: export is 720p with a watermark.',
        '4k work below Creator, or projects that need more media hours than the plan allows.',
        'Cinematic editing that needs frame-level colour and effects. That is a video editor, not a transcript editor.',
      ]],
    ],
    freeRows: [
      ['Media minutes', '60 a month (1 hour)'],
      ['AI credits', '100, granted once'],
      ['Export', '720p with a watermark'],
      ['Transcription languages', '26 (Latin alphabet)'],
      ['Projects', 'unlimited'],
      ['Top-ups', 'not included on Free'],
    ],
    alts: [
      ['Otter.ai', 'Meeting transcription with 300 free minutes a month.', '/ai/otter/'],
      ['ElevenLabs', 'Voice generation and dubbing without the editor.', '/ai/elevenlabs/'],
      ['Canva', 'Design and short video in the browser, with a free plan.', '/ai/canva/'],
    ],
    compare: [
      ['Tool', 'Free tier', 'Best at'],
      ['Descript', '60 media minutes a month, 100 one-time AI credits', 'Editing recordings by their transcript'],
      ['Otter.ai', '300 transcription minutes a month', 'Meeting notes and a searchable transcript archive'],
      ['Canva', 'Free plan with a video editor', 'Design and short social video'],
    ],
    free:
      'Free costs $0 and includes 60 media minutes a month, 100 AI credits granted once, 720p export with a watermark, unlimited projects and transcription in 26 Latin-alphabet languages.',
    paid:
      'Hobbyist is $24 a month billed monthly or $16 billed annually, with 10 media hours and 400 AI credits a month. Creator is $35 or $24 with 30 hours, 800 credits and 4k export. Business is $65 or $50 with 40 hours, 1,500 credits, Brand Studio and dubbing.',
    steps: [
      ['Import the recording', 'Drop in audio or video, or record a screen session inside Descript.'],
      ['Edit the transcript, not the timeline', 'Delete a sentence in the text and the cut happens in the media.'],
      ['Run Studio Sound early', 'Clean the audio first so filler-word removal and captions work on good input.'],
      ['Watch media hours and AI credits separately', 'Media hours cap what you import; credits cap the AI features.'],
      ['Export at the resolution the plan allows', 'Free is 720p with a watermark, Hobbyist 1080p, Creator and Business 4k.'],
    ],
    faqs: [
      ['Is Descript free?', 'Yes. The Free plan costs $0 and includes 60 media minutes a month, 100 AI credits granted once, and 720p export with a watermark.'],
      ['How much is Descript Hobbyist?', '$24 a month billed monthly, or $16 a month billed annually, with 10 media hours and 400 AI credits a month.'],
      ['How much is Descript Creator?', '$35 a month billed monthly, or $24 a month billed annually, with 30 media hours, 800 AI credits and 4k export.'],
      ['What is a media hour?', 'Descript counts uploaded media and media recorded in Descript, transcribed or not. Free includes 60 minutes a month; paid plans start at 10 hours.'],
      ['What are AI credits for?', 'They pay for AI features such as Underlord, Studio Sound, Green Screen, Eye Contact and generated media. Free gets 100 once; paid plans get a monthly amount.'],
      ['Can I publish from the free plan?', 'Only at 720p with a watermark. Watermark-free export starts on Hobbyist, at 1080p.'],
    ],
    official: 'https://www.descript.com/',
    docs: 'https://help.descript.com/script-editing/supported-transcription-languages',
    checked: '18 December 2026',
  },
{
    slug: 'replit',
    vendor: 'Replit',
    charts: false,
    plans: [
      ['Core', '$20/mo monthly, $18/mo annual', 'Up to 30 hours of chat and up to 60 projects on Free Mode, $20 towards more powerful models, unlimited workspaces, AI integrations.'],
      ['Pro', '$100/mo monthly, $90/mo annual', 'Everything in Core plus $100 credits, $100 towards the most powerful models, up to 15 collaborators, database rollback up to 28 days, premium support. Higher credit tiers are listed at $215, $425, $825 and $2,000 a month billed annually.'],
      ['Enterprise', 'custom pricing', 'SSO, SCIM and audit logs, advanced privacy controls, single-tenant and private networking options.'],
    ],
    plansSource: 'https://replit.com/pricing',
    name: 'Replit',
    tagline: 'A browser workspace with an AI agent that builds and hosts apps: $20 a month billed monthly, $18 billed annually.',
    what:
      'Replit runs a development environment in the browser, and its agent builds an app from a description. The workspace, database, hosting and deployment sit in one place, so a project can go from a prompt to a live URL without setting up a machine.',
    deep: [
      'The pricing page lists Core, Pro and Enterprise, not a $0 plan. Core includes Free Mode allowances of up to 30 hours of chat and 60 projects. Eligible new builders can try Core free for 3 days; Core costs $20 monthly or $18 a month billed annually, with $20 towards more powerful models.',
      'Pro is $100 a month billed monthly or $90 billed annually and adds $100 credits, $100 towards the most powerful models, up to 15 collaborators, database rollback up to 28 days and premium support. Replit also sells higher Pro credit tiers at $215, $425, $825 and $2,000 a month billed annually. Usage above the included credits is where a bill grows: the page keeps an FAQ on what happens when credits run out and on effort-based pay-as-you-go pricing.',
    ],
    fits: [
      ['Good fit', [
        'Prototypes and internal tools that need to be hosted the same day.',
        'People who want a database and a live URL without running servers.',
        'Small teams working in one workspace, with up to 15 collaborators on Pro.',
      ]],
      ['Poor fit', [
        'Anyone who needs a permanent $0 plan: the pricing page lists none; eligible new builders can try Core for 3 days.',
        'Production systems that need full control of the infrastructure underneath.',
        'Long-running heavy workloads, where credits rather than the plan price decide the bill.',
      ]],
    ],
    alts: [
      ['Bolt', 'Builds a web app from a description in the browser, with 1M free tokens a month.', '/ai/bolt/'],
      ['Lovable', 'App builder with a free plan that includes 5 daily build credits, up to 30 per month.', '/ai/lovable/'],
      ['ChatGPT', 'Writes and explains code, but does not host it.', '/ai/chatgpt/'],
    ],
    compare: [
      ['Tool', 'Free tier', 'Best at'],
      ['Replit', 'No permanent $0 plan; eligible new builders can try Core for 3 days', 'Agent plus hosting, database and deployment in one place'],
      ['Bolt', '1M tokens a month', 'Getting a working prototype fast'],
      ['Lovable', '5 daily build credits, up to 30 per month', 'Apps with a database and login wired in'],
    ],
    free:
      'The pricing page lists Core, Pro and Enterprise, not a $0 plan. Core includes Free Mode allowances of up to 30 hours of chat and 60 projects. Eligible new builders can try Core free for 3 days; Core costs $20 monthly or $18 a month billed annually.',
    paid:
      'Core is $20 a month billed monthly or $18 billed annually. Pro is $100 or $90 and adds $100 credits, up to 15 collaborators and database rollback, with higher credit tiers up to $2,000 a month billed annually. Enterprise is quoted.',
    steps: [
      ['Describe the app', 'Start a workspace and prompt the agent; it writes files you can still edit by hand.'],
      ['Read the credits before a long build', 'Model usage is what the credits pay for, and the page explains what happens when they run out.'],
      ['Deploy from the workspace', 'Hosting and deployment sit beside the code, so there is no separate pipeline to set up.'],
      ['Pick the billing period deliberately', 'Annual is cheaper: the page labels the yearly prices up to 10% off.'],
      ['Climb credit tiers before changing plans', 'Pro scales from $90 to $2,000 a month billed annually without leaving the plan.'],
    ],
    faqs: [
      ['Is Replit free?', 'The pricing page lists no permanent $0 plan. Eligible new builders can try Core for 3 days. Core includes Free Mode allowances of up to 30 hours of chat and 60 projects, and costs $20 monthly or $18 a month billed annually.'],
      ['How much is Replit Core?', '$20 a month billed monthly, or $18 a month billed annually.'],
      ['How much is Replit Pro?', '$100 a month billed monthly, or $90 a month billed annually at the base tier. Higher credit tiers are listed at $215, $425, $825 and $2,000 a month billed annually.'],
      ['What do the credits pay for?', 'Model usage. Core includes $20 towards more powerful models; Pro includes $100 credits plus $100 towards the most powerful models.'],
      ['What happens when credits run out?', 'The pricing page answers this in its own FAQ, along with effort-based pay-as-you-go pricing and how to cap spend. Read it before a long build rather than after.'],
      ['Is annual billing cheaper?', 'Yes. The page labels yearly prices up to 10% off: Core is $18 against $20 a month, Pro $90 against $100.'],
    ],
    official: 'https://replit.com/',
    docs: 'https://docs.replit.com/help/pricing-and-plans',
    checked: '18 December 2026',
  },
{
    slug: 'copilot',
    vendor: 'GitHub',
    charts: false,
    plans: [
      ['Free', '$0', '2,000 completions a month, no credit card, community support.'],
      ['Pro', '$10/user/mo', 'Unlimited completions and next edit suggestions, Copilot in the cloud and code review, model selection, $15 a month in AI credits.'],
      ['Pro+', '$39/user/mo', 'Everything in Pro plus premium models, audit logs, 4x or more usage and $70 a month in AI credits.'],
      ['Max', '$100/user/mo', 'Everything in Pro+ plus priority access to new models and features, for high-volume agent work.'],
    ],
    plansSource: 'https://github.com/features/copilot/plans',
    name: 'GitHub Copilot',
    tagline: 'Coding assistant inside your editor and on GitHub: 2,000 free completions a month, then $10 a user.',
    what:
      'Copilot completes code as you type, answers questions about a repository, reviews pull requests and can take a task from an issue to a pull request. It works in the editor, on github.com and in the CLI, all against the same repository.',
    deep: [
      'The free plan is a monthly allowance, not a trial: 2,000 completions a month with no card, and it includes the CLI and agent mode with limited usage. Pro removes the completion cap and adds cloud work and code review.',
      'Paid plans are priced per user per month, and each carries a monthly allowance of GitHub AI Credits, where the page states 1 credit equals $0.01. Pro includes $15 a month in credits, Pro+ $70 and Max $200, so the higher tiers buy model access and more usage rather than a different editor.',
    ],
    fits: [
      ['Good fit', [
        'Developers already working in a GitHub repository, where the assistant sees the code and the issues.',
        'Teams that want code review and issue-to-pull-request work in the same place the code lives.',
        'Anyone who wants to test an assistant on 2,000 completions a month before paying.',
      ]],
      ['Poor fit', [
        'Heavy agent work on the free plan: the completion allowance is 2,000 a month and agent usage is limited.',
        'Projects not hosted on GitHub, where much of the issue and review workflow does not apply.',
        'People who need a fixed bill: usage above the monthly credits is what moves the cost.',
      ]],
    ],
    freeRows: [
      ['Completions', '2,000 a month'],
      ['Credit card', 'not required'],
      ['Agent mode and CLI', 'included, with limited usage'],
      ['Cloud work and code review', 'Pro feature'],
      ['Monthly AI credits', 'paid plans only'],
    ],
    alts: [
      ['ChatGPT', 'Answers coding questions without touching the repository.', '/ai/chatgpt/'],
      ['Replit', 'Builds and hosts an app in the browser.', '/ai/replit/'],
      ['Bolt', 'Turns a description into a working web app.', '/ai/bolt/'],
    ],
    compare: [
      ['Tool', 'Free tier', 'Best at'],
      ['GitHub Copilot', '2,000 completions a month', 'Assistance inside the editor and on GitHub'],
      ['Replit', 'No $0 plan listed; Core $20 monthly, $18 annual', 'Building, hosting and deploying an app'],
      ['Bolt', '1M tokens a month', 'A working prototype from a description'],
    ],
    free:
      'Free costs $0, needs no card and includes 2,000 completions a month plus limited agent and CLI usage.',
    paid:
      'Pro is $10 a user a month with unlimited completions and $15 in monthly AI credits. Pro+ is $39 with premium models, audit logs and $70 in credits. Max is $100 with priority access and $200 in credits. The page lists monthly prices per user.',
    steps: [
      ['Start in the repository', 'Copilot reads the code and the issues, so the value depends on working inside GitHub.'],
      ['Use completions before agents', 'Completions are cheap and predictable; agent runs spend the monthly credits faster.'],
      ['Watch the credit allowance', 'The page states 1 AI credit equals $0.01, so the monthly figure is a spending limit, not a count of requests.'],
      ['Turn on code review on a paid plan', 'Review and cloud work start at Pro; they are the reason to move off Free.'],
      ['Add audit logs before a team rollout', 'Audit logs are a Pro+ feature, which matters if someone has to answer for usage later.'],
    ],
    faqs: [
      ['Is GitHub Copilot free?', 'Yes. The Free plan costs $0, needs no credit card and includes 2,000 completions a month.'],
      ['How much is Copilot Pro?', '$10 a user a month, with unlimited completions and $15 a month in AI credits.'],
      ['What does Pro+ add?', '$39 a user a month: premium models, audit logs, 4x or more usage than Pro and $70 a month in AI credits.'],
      ['How much is Copilot Max?', '$100 a user a month, with priority access to new models and $200 a month in AI credits.'],
      ['What is a GitHub AI Credit?', 'The page states 1 AI credit equals $0.01, and each plan includes a monthly allowance that agent work, code review and cloud tasks draw on.'],
      ['Is there an annual price?', 'The plans page lists monthly prices per user and prints no annual price, so this guide quotes only the monthly numbers.'],
    ],
    official: 'https://github.com/features/copilot',
    docs: 'https://docs.github.com/en/copilot/concepts/billing-and-usage/individuals/billing',
    checked: '18 December 2026',
  },
{
    slug: 'jasper',
    vendor: 'Jasper',
    charts: false,
    plans: [
      ['Pro', '$69/seat/mo monthly, $59/seat/mo billed yearly', 'One seat, Canvas, core marketing agents, 2 Brand Voices, 5 knowledge assets, 3 audiences.'],
      ['Business', 'custom pricing', 'Everything in Pro plus custom agents, Jasper Grid, unlimited Brand Voices and knowledge, API access, admin controls and dedicated support.'],
    ],
    plansSource: 'https://www.jasper.ai/pricing',
    name: 'Jasper',
    tagline: 'AI writing for marketing teams: $69 a seat a month billed monthly or $59 billed yearly, and no free plan.',
    what:
      'Jasper writes marketing copy with a brand voice attached. You set up Brand Voices, knowledge and audiences, then produce campaign drafts in Canvas or with its Agents, so the output follows a style guide instead of starting from a blank prompt each time.',
    deep: [
      'There is no free plan. Jasper offers a 7-day Pro trial that requires a credit card and converts to the selected paid plan unless canceled before it ends. Pro is $69 a seat a month billed monthly or $59 a seat a month billed yearly. Business is custom priced.',
      'Pro includes one seat, and adding people means moving to Business, which is quoted rather than listed. Credits appear on Business for usage-based features such as the GEO Hub and Agents; the page says standard writing in Chat and Canvas is not what consumes them.',
    ],
    fits: [
      ['Good fit', [
        'Marketing teams with a brand voice they need every writer to follow.',
        'Producing a campaign across several formats rather than one-off paragraphs.',
        'Teams that already keep style guides and want them enforced in the tool.',
      ]],
      ['Poor fit', [
        'Anyone who wants a free tier: there is none, only a 7-day trial.',
        'Two people sharing one subscription: Pro includes a single seat.',
        'Buyers who need a published per-seat team price. Business is a sales conversation.',
      ]],
    ],
    freeRows: [
      ['Free plan', 'none; 7-day free trial of Pro'],
      ['Trial length', '7 days'],
      ['Seats on Pro', '1'],
      ['Extra seats', 'Business only, custom pricing'],
    ],
    alts: [
      ['ChatGPT', 'General assistant with no brand-voice setup.', '/ai/chatgpt/'],
      ['Claude', 'Long-form writing and editing with a free plan.', '/ai/claude/'],
      ['Grammarly', 'Corrects and rewrites your own text rather than generating campaigns.', '/ai/grammarly/'],
    ],
    compare: [
      ['Tool', 'Free tier', 'Best at'],
      ['Jasper', 'None; 7-day Pro trial', 'On-brand marketing copy at volume'],
      ['ChatGPT', '$0', 'General writing and research'],
      ['Grammarly', '$0', 'Fixing and rewriting text you already wrote'],
    ],
    free:
      'Jasper has no free plan. It offers a 7-day free trial of Pro; after that Pro is $69 a seat a month billed monthly or $59 a seat a month billed yearly.',
    paid:
      'Pro is $69 a seat a month billed monthly or $59 billed yearly and includes one seat. Business is custom priced.',
    steps: [
      ['Set the Brand Voice first', 'Pro allows 2 Brand Voices, 5 knowledge assets and 3 audiences. Set them before writing or every draft reads generic.'],
      ['Use Canvas for campaigns, not one-liners', 'The product is built around producing several assets from one brief.'],
      ['Count the seats', 'Pro is one seat. A second writer means Business, which is quoted.'],
      ['Weigh the yearly commitment', 'Yearly saves about 20% and locks 12 months; monthly costs more but can be paused for 30 days per the page.'],
    ],
    faqs: [
      ['Is Jasper free?', 'No. There is no free plan; Jasper offers a 7-day free trial of Pro instead.'],
      ['How much is Jasper Pro?', '$69 a seat a month billed monthly, or $59 a seat a month billed yearly.'],
      ['How many seats does Pro include?', 'One. More users need the Business plan, which is custom priced.'],
      ['Is yearly billing cheaper?', 'Yes, about 20%: $59 against $69 a seat a month, paid up front with a 12-month commitment.'],
      ['What does Business add?', 'Custom agents, Jasper Grid, unlimited Brand Voices and knowledge, API access, admin controls and dedicated support, with terms quoted by Jasper.'],
      ['What are credits for?', 'Usage-based features on Business such as the GEO Hub and Agents. The page says standard writing in Chat and Canvas does not consume them.'],
    ],
    official: 'https://www.jasper.ai/',
    docs: 'https://help.jasper.ai/hc/en-us/articles/18618674196891-Free-Trial',
    checked: '18 December 2026',
  },
{
    slug: 'midjourney',
    vendor: 'Midjourney',
    charts: false,
    plans: [
      ['Basic', '$10/mo monthly, $8/mo billed yearly', '800 images a month in Fast mode, about 200 image jobs, 3.3 Fast hours, image editing and video.'],
      ['Standard', '$30/mo monthly, $24/mo billed yearly', 'Unlimited images in Relax mode, 15 Fast hours; HD video uses Fast hours, with 3 video jobs at once.'],
      ['Pro', '$60/mo monthly, $48/mo billed yearly', 'Unlimited images and SD video in Relax mode, 30 Fast hours, private creations, 12 image jobs at once; HD video uses Fast hours.'],
      ['Mega', '$120/mo monthly, $96/mo billed yearly', '60 Fast hours, 14,400 Fast images, 12 video jobs at once.'],
    ],
    plansSource: 'https://www.midjourney.com/pricing',
    name: 'Midjourney',
    tagline: 'AI images and short video from prompts: $10 a month billed monthly or $8 billed yearly on the cheapest plan.',
    what:
      'Midjourney generates images and short videos from text prompts in its own web app. You write a prompt, it returns a set of images, and you refine them with variations, edits written in plain language, and upscales.',
    deep: [
      'Every plan is sold monthly or yearly, and the page itself states that yearly is 20% off: Basic is $10 or $8, Standard $30 or $24, Pro $60 or $48, Mega $120 or $96. Both numbers are printed on the page, so both are here.',
      'The plans differ in Fast hours and in what stays unlimited. Basic is metered: 800 Fast images a month, roughly 200 image jobs, and no Relax mode. From Standard up, Relax mode makes images unlimited but slower, and Fast hours buy speed. Private creations start at Pro, which matters as soon as the images are client work.',
    ],
    fits: [
      ['Good fit', [
        'Concept art, moodboards and social imagery where several directions are wanted fast.',
        'People who generate enough to want unlimited-but-slower output, which starts at Standard.',
        'Work that is private: that starts at Pro.',
      ]],
      ['Poor fit', [
        'Anyone who wants a free tier: there is none, Basic is the cheapest plan.',
        'High volume on Basic: 800 Fast images and no Relax mode.',
        'Images that must be private on a low-cost plan; Stealth Mode starts at Pro.',
      ]],
    ],
    freeRows: [
      ['Free plan', 'none; Basic is the cheapest at $10 monthly or $8 yearly'],
      ['Images', '800 a month in Fast mode'],
      ['Fast hours', '3.3'],
      ['Relax mode', 'not included'],
      ['Private creations', 'Pro and above'],
    ],
    alts: [
      ['Canva', 'Templates, design and AI images in one editor, with a free plan.', '/ai/canva/'],
      ['Runway', 'AI video generation and shot repair.', '/ai/runway/'],
    ],
    compare: [
      ['Tool', 'Free tier', 'Best at'],
      ['Midjourney', 'None; Basic $10 monthly or $8 yearly', 'Prompt-driven images and short video'],
      ['Canva', 'Free plan', 'Design and layout around the images'],
      ['Runway', '125 one-time credits', 'AI video and repairing existing shots'],
    ],
    free:
      'Midjourney has no free plan. Basic is the cheapest at $10 a month billed monthly or $8 billed yearly, with 800 Fast images a month, about 200 image jobs, and no Relax mode.',
    paid:
      'Standard is $30 a month billed monthly or $24 billed yearly, with unlimited Relax-mode images and 15 Fast hours. Pro is $60 or $48 and adds private creations plus unlimited SD video in Relax mode; HD video uses Fast hours. Mega is $120 or $96 with 60 Fast hours.',
    steps: [
      ['Prompt, then vary', 'A job returns four images; variations, edits and upscales are separate jobs and each uses Fast time.'],
      ['Watch Fast hours, not time on the site', 'A Fast hour is processing time, not an hour spent browsing or waiting.'],
      ['Use Relax mode for volume', 'From Standard up, Relax makes images unlimited but slower, which is what makes heavy use affordable.'],
      ['Pick Pro for private work', 'Private creations start at Pro; Basic and Standard do not include them.'],
      ['Pay yearly only when you are sure', 'Yearly is 20% off and paid up front.'],
    ],
    faqs: [
      ['Is Midjourney free?', 'No. There is no free plan. Basic at $10 a month billed monthly or $8 billed yearly is the cheapest.'],
      ['How much are the plans?', 'Basic $10 or $8, Standard $30 or $24, Pro $60 or $48, Mega $120 or $96 a month. The lower number is billed yearly, at 20% off.'],
      ['What is a Fast hour?', 'Sixty minutes of processing time for images or video. It is not time spent on the website or waiting for a result.'],
      ['How many images do I get?', 'Basic includes 800 Fast images a month, about 200 image jobs. Standard and above include unlimited images in Relax mode, which runs slower.'],
      ['Are my images private?', 'Private creations start at Pro. Basic and Standard do not include them.'],
      ['Can I make video?', 'Yes. Standard and above support HD video using Fast hours; Pro and Mega also include unlimited SD video in Relax mode.'],
    ],
    official: 'https://www.midjourney.com/',
    docs: 'https://docs.midjourney.com/hc/en-us/articles/27870484040333-Comparing-Midjourney-Plans',
    checked: '18 December 2026',
  },

];

export const aiTool = (slug: string) => AI_TOOLS.find((t) => t.slug === slug);
