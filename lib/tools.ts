import fs from 'node:fs';
import path from 'node:path';

export type Tool = {
  slug: string;
  name: string;
  tag: string;
  desc: string;
  how: string[];
  /** One-line summary used on the card, the alt text and the meta description. */
  short: string;
  /** Optional search-facing title; falls back to the name. */
  title?: string;
  faq?: [string, string][];
  /** Whether /tools/<slug>.webp exists, set when the index renders. */
  art?: boolean;
};

export const TOOLS: Tool[] = [
  {
    slug: 'image-generator',
    name: 'AI image generator',
    tag: 'AI',
    desc: 'Text se image banaiye, phir 1:1, 16:9, 9:16 ya 4:5 me crop karke download kijiye. Free, koi signup nahi.',
    short: 'Text se image, free',
    how: [
      'Prompt likhein - English me behtar results aate hain.',
      'Generate image dabaiye; free route 512x512 deta hai.',
      'Shape chunein aur Download dabaiye - image us shape me centre se crop hoti hai.',
    ],
    faq: [
      ['Kya ye free hai?', 'Haan. Pollinations ke free turbo model se 512x512 image banti hai, koi key ya signup nahi.'],
      ['Bade size kyun nahi milte?', 'Free route 512 se bade size par payment maangta hai. Aap crop se shape badal sakte hain, resolution 512 hi rehta hai.'],
      ['Mera prompt kahan jaata hai?', 'Pollinations ke server par. Site kuch save nahi karti, isliye private detail na likhein.'],
      ['Image nahi aa rahi to?', 'Free route busy ho sakta hai. 10-20 second baad dobara try karein ya prompt chhota karein.'],
    ],
  },
  {
    slug: 'video-maker',
    name: 'Video maker',
    tag: 'Video',
    desc: 'Images se short video banaiye: slow zoom, ek caption, webm download. Sab browser me, kuch upload nahi.',
    short: 'Turn images into a short clip',
    how: [
      'Ek se chhe images chuniye.',
      'Caption likhiye, size (landscape, portrait, square) aur har image ka time chuniye.',
      'Make video dabaiye, phir Download webm.',
    ],
    faq: [
      ['Kya ye AI video generator hai?', 'Nahi. Ye images se slideshow banata hai (zoom + caption). Text-to-video AI models paid ya key wale hote hain.'],
      ['Kaunsa format milta hai?', 'WebM (VP9). Chrome, Edge, Firefox aur VLC chalate hain; QuickTime nahi.'],
      ['Kitni images daal sakte hain?', 'Chhe tak, har ek 5 second tak. Total video 30 second tak.'],
      ['Kahan process hota hai?', 'Aapke browser me, canvas se seedha record hota hai. Koi upload nahi.'],
    ],
  },
  {
    slug: 'text-to-speech',
    name: 'Text to speech',
    tag: 'Audio',
    desc: 'Likha hua text browser se suniye: Hindi aur English voices, speed aur pitch control. Kuch upload nahi hota, koi key nahi.',
    short: 'Read text aloud in the browser',
    how: [
      'Text box me apna text likhein ya paste karein.',
      'Voice, speed aur pitch chunein.',
      'Sunao dabaiye - browser padh kar sunata hai. Stop se rukta hai.',
    ],
    faq: [
      ['Kya audio download ho sakta hai?', 'Nahi. Browser ka speech engine audio file nahi deta, isliye yahan sirf sunne ka option hai.'],
      ['Kaunsi voices milti hain?', 'Jo aapke device pe installed hain. Hindi voice na dikhe to OS ki language settings se add karein.'],
      ['Kya mera text kahin jaata hai?', 'Nahi. Speech aapke browser me banti hai, text server par upload nahi hota.'],
      ['Mobile par chalta hai?', 'Haan, Android Chrome aur iOS Safari dono me chalta hai, par voices device pe depend karti hain.'],
    ],
  },
  {
    slug: 'pdf-compress',
    name: 'PDF compress',
    tag: 'Files',
    desc: 'PDF ka size kam karein browser me: har page image ban kar naya PDF banta hai. Kuch upload nahi hota.',
    short: 'Make a PDF smaller, offline',
    how: [
      'PDF chuniye - kaam turant shuru ho jaata hai.',
      'Resolution aur image quality slider se file size control karein.',
      'Ready hone par Download PDF dabaiye.',
    ],
    faq: [
      ['Kya PDF compress hone se text kharab hota hai?', 'Text image ban jaata hai, isliye select ya search nahi kar payenge. Dikhne me waisa hi rehta hai.'],
      ['Kahan process hota hai?', 'Aapke browser me. File server par upload nahi hoti.'],
      ['Password wali PDF chalegi?', 'Nahi. Password-protected PDF par tool error batata hai.'],
      ['Kitna size kam hota hai?', 'Ye file par depend karta hai: scanned PDFs me 50-80% tak, text-only PDFs me kam. Slider se adjust karein.'],
    ],
  },
  {
    slug: 'screen-recorder',
    name: 'Screen recorder',
    tag: 'Video',
    desc: 'Screen (aur chahain to mic) record karein, seedha browser me. File webm me download hoti hai, kuch upload nahi hota.',
    short: 'Record your screen, no install',
    how: [
      'Start recording dabaiye, browser jo window ya tab share karne ko kahe wo chunein.',
      'Mic chahiye to checkbox pehle se on rakhein.',
      'Kaam khatam hone par Stop recording dabaiye.',
      'Download se webm file apne device par save karein.',
    ],
    faq: [
      ['Recording kahan save hoti hai?', 'Aapke browser ke memory me, aur download karne par aapke device par. Server par kuch nahi jaata.'],
      ['Kaunsa format milta hai?', 'WebM (VP9/VP8 + Opus). Chrome, Edge, Firefox aur VLC ise chalate hain; QuickTime me nahi chalti.'],
      ['Mobile par chalta hai?', 'Nahi. Screen share karne ka API desktop browsers me hai, isliye ye tool desktop ke liye hai.'],
      ['Mic ki permission nahi di to?', 'Recording sirf video ki hoti hai, audio ke bina. Aap baad me dobara try kar sakte hain.'],
    ],
  },
  {
    slug: 'notes',
    name: 'Notes maker',
    tag: 'Writing',
    desc: 'Notes likhiye, browser me save kijiye, aur .txt ya .md me download karein. Koi account nahi, kuch upload nahi hota.',
    short: 'Quick notes, saved in your browser',
    how: [
      'New note dabaiye, title aur text likhiye.',
      'Kuch save nahi karna padta - type karte hi browser me save hota hai.',
      'Download .txt ya .md se file apne device par lein.',
      'Delete se note hat jaata hai; saara data isi browser me rehta hai.',
    ],
    faq: [
      ['Notes kahan save hote hain?', 'Aapke browser ke localStorage me. Server par kuch nahi jaata, aur doosre device par apne aap nahi aate.'],
      ['Browser data clear karne se notes chale jayenge?', 'Haan. Isliye zaroori notes Download .txt ya .md se save kar lein.'],
      ['Kya notes ka koi limit hai?', 'Aapke browser ki storage jitni allow kare. Practically 200 notes tak comfortable hai.'],
    ],
  },
  {
    slug: 'calculator',
    name: 'Calculator',
    tag: 'Math',
    desc: 'A calculator that runs in the browser: add, subtract, multiply and divide with buttons or the keyboard.',
    short: 'Basic sums, right in the browser',
    how: ['Type a number, or press the digits on screen.', 'Pick an operator (+, −, ×, ÷).', 'Press = or Enter to see the result.', 'Press C to clear and start again.'],
  },
  {
    slug: 'image-to-pdf',
    name: 'Image to PDF',
    tag: 'Files',
    desc: 'Turn one or more images into a single PDF. Everything happens in your browser, nothing is uploaded to a server.',
    short: 'Turn photos into one PDF',
    how: ['Drop your images here or pick them from your device.', 'Drag to set the order you want in the PDF.', 'Press Make PDF and the file downloads.'],
  },
  {
    slug: 'books',
    name: 'Books',
    tag: 'Reading',
    desc: 'Free public-domain books from Project Gutenberg with search and category filters.',
    short: '110 free public-domain books',
    how: ['Search by title or author, or pick a category.', 'Open the book page on Project Gutenberg.', 'Read online or download the format you want.'],
  },
  {
    slug: 'percentage',
    name: 'Percentage',
    tag: 'Math',
    desc: 'Work out a percentage of a number, what percent one number is of another, and percentage increase or decrease.',
    short: 'Percentages without a calculator app',
    how: ['Pick the kind of percentage you need.', 'Fill the two values.', 'The answer updates as you type.'],
  },
  {
    slug: 'age-calculator',
    name: 'Age Calculator',
    tag: 'Dates',
    desc: 'Find an exact age in years, months and days from a date of birth.',
    short: 'Exact age in years, months and days',
    how: ['Enter the date of birth.', 'Enter the date to measure to, or leave it as today.', 'Read the age in years, months and days.'],
  },
  {
    slug: 'unit-converter',
    name: 'Unit Converter',
    tag: 'Math',
    desc: 'Convert length, weight, temperature and data sizes in the browser.',
    short: 'Length, weight, data and temperature',
    how: ['Choose what you are converting (length, weight, temperature, data).', 'Type the value and pick both units.', 'The converted value shows as you type.'],
  },
  {
    slug: 'qr-code',
    name: 'QR Code',
    tag: 'Utilities',
    desc: 'Make a QR code from any text or link and download it as an image.',
    short: 'Make a QR code from any link or text',
    how: ['Paste a link or type text.', 'The QR code is drawn as you type.', 'Press Download to save the PNG.'],
  },
  {
    slug: 'word-counter',
    name: 'Word Counter',
    tag: 'Text',
    desc: 'Count words, characters, sentences and paragraphs, and see reading time.',
    short: 'Words, characters and reading time',
    how: ['Paste or type your text.', 'The counts update with every keystroke.', 'Reading time is based on 200 words a minute.'],
  },
  {
    slug: 'password-generator',
    name: 'Password Generator',
    tag: 'Security',
    desc: 'Generate a strong random password in your browser. Nothing is sent anywhere and nothing is saved.',
    short: 'Strong random passwords, made locally',
    how: ['Set the length and which characters to include.', 'Press Generate.', 'Copy the password and save it in your password manager.'],
  },
  {
    slug: 'text-case',
    name: 'Text Case',
    tag: 'Text',
    desc: 'Change text to UPPER CASE, lower case, Title Case, Sentence case, or slug-form.',
    short: 'UPPER, lower, Title and Sentence case',
    how: ['Paste your text.', 'Press the case you want.', 'Copy the result.'],
  },

  {
    slug: 'json-formatter',
    name: 'JSON Formatter',
    tag: 'Developer',
    desc: 'Paste JSON and get it formatted, minified or checked for errors, with the message the parser gives for anything invalid. No upload, nothing stored.',
    short: 'Format, minify and check JSON',
    how: [
      'Paste your JSON into the box.',
      'Press Format to indent it, or Minify to strip every space.',
      'If it is broken, the error message says what the parser expected.',
    ],
  },
  {
    slug: 'base64',
    name: 'Base64 Encoder / Decoder',
    tag: 'Developer',
    desc: 'Convert text to Base64 and back, including UTF-8 characters. Runs in the browser, so nothing you paste leaves the page.',
    short: 'Encode or decode Base64 text',
    how: [
      'Paste the text or the Base64 string.',
      'Press Encode to Base64 or Decode back to text.',
      'Copy the result with one click.',
    ],
  },
  {
    slug: 'url-encode',
    name: 'URL Encoder / Decoder',
    tag: 'Developer',
    desc: 'Percent-encode a URL or a query value so it survives spaces, ampersands and non-English characters, and decode one back.',
    short: 'Percent-encode a URL or query value',
    how: [
      'Paste the URL or text.',
      'Press Encode for percent-encoding, Decode to reverse it.',
      'Copy the encoded string into your link.',
    ],
  },
  {
    slug: 'timestamp-converter',
    name: 'Unix Timestamp Converter',
    tag: 'Developer',
    desc: 'Turn a Unix timestamp into a readable date in local time, UTC and ISO 8601, or turn a date back into a timestamp.',
    short: 'Unix time to a real date and back',
    how: [
      'Paste a timestamp in seconds, or press Now.',
      'Read the same moment as local time, UTC and ISO 8601.',
      'To go the other way, pick a date and press Convert.',
    ],
  },
  {
    slug: 'color-picker',
    name: 'Color Picker and Converter',
    tag: 'Design',
    desc: 'Pick a colour and get its HEX, RGB and HSL values, ready to copy into CSS.',
    short: 'HEX, RGB and HSL in one place',
    how: [
      'Pick a colour with the swatch, or type a HEX code.',
      'Read the same colour as HEX, RGB and HSL.',
      'Copy the value you need.',
    ],
  },
  {
    slug: 'hash-generator',
    name: 'SHA Hash Generator',
    tag: 'Security',
    desc: 'Generate SHA-1, SHA-256, SHA-384 and SHA-512 hashes of any text using the browser Web Crypto API.',
    short: 'SHA hashes of any text',
    how: [
      'Paste the text.',
      'Choose the algorithm.',
      'Press Generate hash and copy the hex digest.',
    ],
  },
  {
    slug: 'lorem-ipsum',
    name: 'Lorem Ipsum Generator',
    tag: 'Text',
    desc: 'Generate placeholder paragraphs for a layout or a mockup, and copy them in one click.',
    short: 'Placeholder paragraphs for mockups',
    how: [
      'Choose how many paragraphs you need.',
      'Press Generate.',
      'Copy all of it, or copy a single paragraph.',
    ],
  },
  {
    slug: 'random-number',
    name: 'Random Number Generator',
    tag: 'Utilities',
    desc: 'Draw random numbers in a range using the browser cryptographic random source, one or many at a time.',
    short: 'Random numbers in any range',
    how: [
      'Set the minimum, the maximum and how many numbers you want.',
      'Press Generate.',
      'Copy the list.',
    ],
  },
  {
    slug: 'emi-calculator',
    name: 'EMI Calculator',
    tag: 'Finance',
    desc: 'Work out the monthly EMI, the total interest and the total payment on a loan, using the standard reducing-balance formula.',
    short: 'Monthly EMI, interest and total',
    how: [
      'Enter the loan amount.',
      'Enter the yearly interest rate and the number of months.',
      'Read the monthly EMI, total interest and total payment.',
    ],
  },
  {
    slug: 'gst-calculator',
    name: 'GST Calculator',
    tag: 'Finance',
    desc: 'Add GST to an amount or take it out, with the CGST and SGST split shown.',
    short: 'Add or remove GST with the CGST split',
    how: [
      'Enter the amount.',
      'Pick the GST rate and whether the amount is before or after GST.',
      'Read the base amount, GST, CGST and SGST.',
    ],
  },
  {
    slug: 'percentage-change',
    name: 'Percentage Change Calculator',
    tag: 'Math',
    desc: 'Find the percentage increase or decrease between two numbers.',
    short: 'Increase or decrease between two numbers',
    how: [
      'Enter the old value.',
      'Enter the new value.',
      'Read the change as a percentage.',
    ],
  },
  {
    slug: 'date-difference',
    name: 'Date Difference Calculator',
    tag: 'Dates',
    desc: 'Count the days, weeks and months between two dates.',
    short: 'Days, weeks and months between dates',
    how: [
      'Pick the first date.',
      'Pick the second date.',
      'Read the difference in days, weeks and months.',
    ],
  },
  {
    slug: 'timezone-converter',
    name: 'Time Zone Converter',
    tag: 'Dates',
    desc: 'See one moment in ten time zones at once, and check what time a call lands in another country.',
    short: 'One moment in ten time zones',
    how: [
      'Pick the date and time.',
      'Choose the time zone that time is in.',
      'Read the same moment in every zone below.',
    ],
  },
  {
    slug: 'slug-generator',
    name: 'Slug Generator',
    tag: 'Text',
    desc: 'Turn a title into a clean URL slug: lowercase, hyphens, no accents, no punctuation.',
    short: 'Turn a title into a clean URL slug',
    how: [
      'Type or paste a title.',
      'The slug updates as you type.',
      'Copy it into your URL.',
    ],
  },
  {
    slug: 'character-counter',
    name: 'Character Counter',
    tag: 'Text',
    desc: 'Count characters with and without spaces, plus words, sentences and lines as you type.',
    short: 'Characters with and without spaces',
    how: [
      'Paste your text.',
      'Every count updates with each keystroke.',
      'Useful for meta descriptions and post length limits.',
    ],
  },
  {
    slug: 'csv-to-json',
    name: 'CSV to JSON Converter',
    tag: 'Developer',
    desc: 'Turn a CSV table into JSON in the browser, with quoted commas handled, and download the result as a .json file.',
    short: 'Turn a CSV table into JSON',
    how: [
      'Paste your CSV with a header row first.',
      'Press Convert to JSON.',
      'Copy the JSON or download it as a file.',
    ],
  },
  {
    slug: 'password-strength',
    name: 'Password Strength Checker',
    tag: 'Security',
    desc: 'Check how strong a password is: length, character mix and the estimated bits of entropy. Nothing is sent anywhere.',
    short: 'See how strong a password really is',
    how: [
      'Type the password you want to check.',
      'Read which checks it passes and the estimated bits.',
      'Change it until every check is green.',
    ],
  },
  {
    slug: 'image-compress',
    name: 'Image Compressor',
    tag: 'Files',
    desc: 'Shrink a photo before you upload it, with a quality slider. The image is compressed in the browser and downloaded as a smaller JPEG.',
    short: 'Shrink a photo before you upload it',
    how: [
      'Pick an image from your device.',
      'Set the quality with the slider.',
      'Press Compress and download.',
    ],
  },
  {
    slug: 'image-resize',
    name: 'Image Resizer',
    tag: 'Files',
    desc: 'Resize an image to an exact width and download a PNG, keeping the aspect ratio.',
    short: 'Resize an image to an exact width',
    how: [
      'Pick an image.',
      'Type the width you need.',
      'Press Resize and download.',
    ],
  },
  {
    slug: 'jpg-to-png',
    name: 'JPG to PNG Converter',
    tag: 'Files',
    desc: 'Convert a JPG photo to PNG in the browser, without uploading it anywhere.',
    short: 'Convert JPG photos to PNG',
    how: [
      'Pick a JPG image.',
      'Press Convert to PNG.',
      'The PNG downloads straight away.',
    ],
  },
  {
    slug: 'png-to-jpg',
    name: 'PNG to JPG Converter',
    tag: 'Files',
    desc: 'Convert a PNG to JPG, which usually makes the file smaller, right inside your browser.',
    short: 'Convert PNG images to JPG',
    how: [
      'Pick a PNG image.',
      'Press Convert to JPG.',
      'The JPG downloads straight away.',
    ],
  },
  {
    slug: 'youtube-thumbnail',
    name: 'YouTube Thumbnail Downloader',
    tag: 'Video',
    desc: 'Get the four thumbnail images of any YouTube video from its link, in full, high, medium and small sizes.',
    short: 'All four thumbnails of any video',
    how: [
      'Paste the YouTube video link.',
      'All four thumbnail sizes appear.',
      'Open the one you want at full size.',
    ],
  },
  {
    slug: 'youtube-timestamp',
    name: 'YouTube Timestamp Generator',
    tag: 'Video',
    desc: 'Turn a list of chapter titles into timestamped lines you can paste into a YouTube description.',
    short: 'Chapter timestamps for a description',
    how: [
      'Paste one chapter title per line.',
      'Set how many seconds each line should get.',
      'Copy the timestamped list into your description.',
    ],
  },

  {
    slug: 'youtube-transcript',
    name: 'Transcript Cleaner',
    tag: 'Video',
    desc: 'Paste a YouTube transcript, an SRT or a VTT file and get clean readable text: timestamps, cue numbers and tags are stripped out, ready to copy or download as .txt.',
    short: 'Clean up a pasted transcript',
    how: [
      'Open the video on YouTube, choose Show transcript, and copy it. Or open the .srt or .vtt file you already have.',
      'Paste it into the box. The clean text appears as you paste.',
      'Add the video title if you want the .txt file named after it, then copy or download.',
    ],
  },

  {
    slug: 'cgpa-to-percentage',
    name: 'CGPA to Percentage Calculator',
    title: 'CGPA to Percentage Calculator (10-Point Scale, All Universities)',
    tag: 'Student',
    desc: 'Turn a 10-point CGPA into a percentage with the CBSE 9.5 rule, a plain 10x multiplier, or your own university formula, and see what all three would give.',
    short: 'Convert CGPA to percentage',
    how: [
      'Type your CGPA, for example 8.4.',
      'Pick the formula your university or board uses. My own multiplier takes any number.',
      'The percentage updates as you type, and the bars show what the other two formulas would give.',
    ],
    faq: [
      ['Which formula is official for CBSE?', 'CBSE circular No. 24/2010, dated 28 May 2010, gives the overall indicative percentage of marks as 9.5 x CGPA. Read on 13 December 2026.'],
      ['Why do some colleges use a different formula?', 'Universities are free to use their own conversion. Some engineering colleges multiply CGPA by 10, some subtract 0.75 first and then multiply by 10. What this page shows is indicative: the percentage on your marksheet or conversion certificate is the one that counts.'],
      ['Does this work for a 4-point GPA?', 'No. These multipliers are for a 10-point CGPA. For a 4-point GPA, use the conversion table your university publishes.'],
    ],
  },

  {
    slug: 'number-to-words',
    name: 'Number to Words in Rupees',
    title: 'Number to Words in Rupees Converter (Cheque and Invoice Wording)',
    tag: 'Text',
    desc: 'Write a number in words in Indian numbering (lakh, crore) or international numbering (million, billion), with rupee and paise wording for invoices and cheques.',
    short: 'Write rupees in words for cheques',
    how: [
      'Type the number, with or without commas. Two decimal places are allowed.',
      'Pick Indian numbering for lakh and crore, or international for million and billion.',
      'Tick the rupee box for cheque and invoice wording, then copy the words.',
    ],
    faq: [
      ['What is the difference between Indian and international numbering?', 'Indian numbering groups digits in pairs after the first three: thousand, lakh (1,00,000), crore (1,00,00,000), arab. International numbering groups in threes: thousand, million, billion. So 12,34,567 is Twelve Lakh Thirty-Four Thousand Five Hundred Sixty-Seven in Indian numbering, and One Million Two Hundred Thirty-Four Thousand Five Hundred Sixty-Seven in international numbering.'],
      ['Can I use it for a cheque?', 'Yes. Tick the rupee box and it writes Rupees ... and Paise ... only, which is the wording banks expect.'],
      ['Is it free?', 'Yes, free with no signup and no limit. The conversion happens in your browser.'],
    ],
  },

  {
    slug: 'pdf-merge',
    name: 'PDF Merge',
    tag: 'Files',
    desc: 'Combine two or more PDFs into one file in the order you choose. Everything happens in your browser, so the documents are never uploaded.',
    short: 'Combine several PDFs into one',
    how: [
      'Pick two or more PDF files.',
      'Check the order in the list; remove anything you picked by mistake.',
      'Press Merge into one PDF and the merged file downloads.',
    ],
  },
  {
    slug: 'pdf-split',
    name: 'PDF Split',
    tag: 'Files',
    desc: 'Pull pages out of a PDF and save them as a new file: pick a range like 1-3, 5, 8-10. Runs in the browser, nothing is uploaded.',
    short: 'Keep only the pages you need',
    how: [
      'Pick the PDF you want to split.',
      'Type the pages you want to keep, for example 1-3, 5, 8-10.',
      'Press Save these pages as a PDF and the new file downloads.',
    ],
  },
  {
    slug: 'pdf-to-text',
    name: 'PDF to Text',
    tag: 'Files',
    desc: 'Extract the text of a PDF into a plain text file you can search and edit, page by page. The PDF stays on your device.',
    short: 'Pull the text out of a PDF',
    how: [
      'Pick a PDF with a text layer.',
      'The text is read page by page in the browser.',
      'Copy it, or download it as a .txt file.',
    ],
  },
  {
    slug: 'word-to-pdf',
    name: 'Word to PDF',
    tag: 'Files',
    desc: 'Turn a .docx Word document into a PDF in the browser. Text, paragraphs and headings are kept on clean A4 pages.',
    short: 'Turn a .docx into a PDF',
    how: [
      'Pick a .docx file (an old .doc has to be saved as .docx first).',
      'The text is laid out on A4 pages in the browser.',
      'The PDF downloads straight away.',
    ],
  },
];

export const TOOL_BY_SLUG = new Map(TOOLS.map((t) => [t.slug, t]));

/**
 * Tools ship an illustration at /tools/<slug>.webp. Newer tools do not have one
 * yet, and a missing file would render as a broken image, so the pages ask this
 * first and fall back to the tool's initial.
 */
const TOOL_ART = (() => {
  try {
    return new Set(
      fs.readdirSync(path.join(process.cwd(), 'public', 'tools'))
        .filter((f) => f.endsWith('.webp'))
        .map((f) => f.slice(0, -5)),
    );
  } catch {
    return new Set<string>();
  }
})();

export function hasToolArt(slug: string): boolean {
  return TOOL_ART.has(slug);
}
