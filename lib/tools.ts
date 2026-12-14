export type Tool = {
  slug: string;
  name: string;
  icon: string;
  tag: string;
  desc: string;
  how: string[];
};

export const TOOLS: Tool[] = [
  {
    slug: 'calculator',
    name: 'Calculator',
    icon: '🧮',
    tag: 'Math',
    desc: 'A calculator that runs in the browser: add, subtract, multiply and divide with buttons or the keyboard.',
    how: ['Type a number, or press the digits on screen.', 'Pick an operator (+, −, ×, ÷).', 'Press = or Enter to see the result.', 'Press C to clear and start again.'],
  },
  {
    slug: 'image-to-pdf',
    name: 'Image to PDF',
    icon: '🖼️',
    tag: 'Files',
    desc: 'Turn one or more images into a single PDF. Everything happens in your browser, nothing is uploaded to a server.',
    how: ['Drop your images here or pick them from your device.', 'Drag to set the order you want in the PDF.', 'Press Make PDF and the file downloads.'],
  },
  {
    slug: 'books',
    name: 'Books',
    icon: '📚',
    tag: 'Reading',
    desc: 'Free public-domain books from Project Gutenberg with search and category filters.',
    how: ['Search by title or author, or pick a category.', 'Open the book page on Project Gutenberg.', 'Read online or download the format you want.'],
  },
  {
    slug: 'percentage',
    name: 'Percentage',
    icon: '➗',
    tag: 'Math',
    desc: 'Work out a percentage of a number, what percent one number is of another, and percentage increase or decrease.',
    how: ['Pick the kind of percentage you need.', 'Fill the two values.', 'The answer updates as you type.'],
  },
  {
    slug: 'age-calculator',
    name: 'Age Calculator',
    icon: '🎂',
    tag: 'Dates',
    desc: 'Find an exact age in years, months and days from a date of birth.',
    how: ['Enter the date of birth.', 'Enter the date to measure to, or leave it as today.', 'Read the age in years, months and days.'],
  },
  {
    slug: 'unit-converter',
    name: 'Unit Converter',
    icon: '📐',
    tag: 'Math',
    desc: 'Convert length, weight, temperature and data sizes in the browser.',
    how: ['Choose what you are converting (length, weight, temperature, data).', 'Type the value and pick both units.', 'The converted value shows as you type.'],
  },
  {
    slug: 'qr-code',
    name: 'QR Code',
    icon: '🔳',
    tag: 'Utilities',
    desc: 'Make a QR code from any text or link and download it as an image.',
    how: ['Paste a link or type text.', 'The QR code is drawn as you type.', 'Press Download to save the PNG.'],
  },
  {
    slug: 'word-counter',
    name: 'Word Counter',
    icon: '🔤',
    tag: 'Text',
    desc: 'Count words, characters, sentences and paragraphs, and see reading time.',
    how: ['Paste or type your text.', 'The counts update with every keystroke.', 'Reading time is based on 200 words a minute.'],
  },
  {
    slug: 'password-generator',
    name: 'Password Generator',
    icon: '🔐',
    tag: 'Security',
    desc: 'Generate a strong random password in your browser. Nothing is sent anywhere and nothing is saved.',
    how: ['Set the length and which characters to include.', 'Press Generate.', 'Copy the password and save it in your password manager.'],
  },
  {
    slug: 'text-case',
    name: 'Text Case',
    icon: '🔠',
    tag: 'Text',
    desc: 'Change text to UPPER CASE, lower case, Title Case, Sentence case, or slug-form.',
    how: ['Paste your text.', 'Press the case you want.', 'Copy the result.'],
  },
];

export const TOOL_BY_SLUG = new Map(TOOLS.map((t) => [t.slug, t]));
