// Single registry: pages, sitemaps, upload checks and engines are all driven from here.
import { fill } from './i18n.js';
const IMG = ['jpg', 'jpeg', 'jfif', 'png', 'webp', 'gif', 'bmp', 'tif', 'tiff', 'heic', 'heif', 'avif'];
const f = (name, ext, about, tip) => ({ name, ext, about, tip });

export const FORMATS = {
  pdf: f('PDF', ['pdf'], 'PDF keeps fonts, spacing and page breaks the same on every device.', 'If the PDF is a scan, run OCR first so there is real text to work with.'),
  word: f('Word', ['docx', 'doc', 'odt'], 'Word documents are easy to rewrite, but their layout can shift between computers.', 'Accept or reject tracked changes before converting.'),
  docx: f('DOCX', ['docx'], 'DOCX is the XML-based Word format used since 2007, and most word processors open it.', 'Embed unusual fonts in the DOCX so their shapes carry over.'),
  excel: f('Excel', ['xlsx', 'xls', 'ods'], 'Excel workbooks hold live cells and formulas rather than fixed pages.', 'Set a print area first if a sheet is wider than one page.'),
  pptx: f('PPTX', ['pptx', 'ppt', 'odp'], 'PPTX stores slides as editable shapes, text boxes and images.', 'Animations have no equivalent on a static page, so check the final state of each slide.'),
  csv: f('CSV', ['csv'], 'CSV is plain rows of comma-separated values with no styling.', 'Save the CSV as UTF-8 so accented letters survive.'),
  rtf: f('RTF', ['rtf'], 'RTF is an older rich-text format that nearly every editor can read.', 'Large pictures make RTF files heavy; shrink them first.'),
  text: f('Text', ['txt'], 'A text file holds characters only, with no fonts or pictures.', 'Use UTF-8 encoding for accented letters.'),
  html: f('HTML', ['html', 'htm'], 'HTML describes a web page and reflows to fit any screen.', 'Put styles and images inside the file: remote resources are not loaded.'),
  epub: f('EPUB', ['epub'], 'EPUB is a reflowable ebook format that adapts to the reader\'s font size.', 'Only DRM-free books can be converted.'),
  mobi: f('MOBI', ['mobi'], 'MOBI is the older Kindle ebook format.', 'Newer Kindles prefer EPUB or AZW3, so keep MOBI for older devices.'),
  azw3: f('AZW3', ['azw3'], 'AZW3 is the Kindle format that added richer styling than MOBI.', 'Copy it to a Kindle by USB cable.'),
  djvu: f('DJVU', ['djvu', 'djv'], 'DJVU compresses scanned books very tightly, but few apps open it.', 'Expect a larger file, because DJVU compression is hard to match.'),
  xps: f('XPS', ['xps', 'oxps'], 'XPS is Microsoft\'s fixed-page format, usually made by a Windows print dialog.', 'XPS pages convert one to one.'),
  svg: f('SVG', ['svg'], 'SVG stores shapes as math, so it stays sharp at any zoom.', 'Convert text to outlines if the drawing uses a rare font.'),
  eps: f('EPS', ['eps'], 'EPS is a vector format from print workflows that many modern apps no longer open.', 'Only the artwork inside the bounding box is kept.'),
  image: f('Image', IMG, 'Image files hold a grid of pixels and no selectable text.', 'Choose several images at once and they are added in the order listed.'),
  jpg: f('JPG', ['jpg', 'jpeg'], 'JPG makes small photo files by discarding detail the eye rarely notices.', 'JPG has no transparency, so clear areas become white.'),
  jpeg: f('JPEG', ['jpeg', 'jpg'], 'JPEG and JPG are the same format with two spellings of the extension.', 'Use this when a site insists on the .jpg spelling.'),
  jfif: f('JFIF', ['jfif'], 'JFIF is a JPEG photo that Windows browsers sometimes save under a different extension.', 'The picture looks the same; only the container name differs.'),
  png: f('PNG', ['png'], 'PNG is lossless and supports transparency, which suits screenshots and logos.', 'Photos saved as PNG can be several times larger than JPG.'),
  webp: f('WebP', ['webp'], 'WebP is a web image format that is usually smaller than JPG or PNG.', 'Check that the app you are sending it to accepts WebP.'),
  gif: f('GIF', ['gif'], 'GIF is limited to 256 colors and can hold a short animation.', 'Only the first frame of an animation is used.'),
  heic: f('HEIC', ['heic', 'heif'], 'HEIC is the space-saving format iPhones use for photos.', 'Photo orientation is applied, so pictures do not end up sideways.'),
  avif: f('AVIF', ['avif'], 'AVIF is a newer web image format with very strong compression.', 'Many desktop editors still cannot open AVIF, so keep a converted copy.'),
  tiff: f('TIFF', ['tif', 'tiff'], 'TIFF is a high-quality format common in scanning, print and archiving.', 'TIFF files are large; pick JPG for email.'),
  mp3: f('MP3', ['mp3'], 'MP3 plays on practically anything and keeps audio files small.', 'Converting from another lossy format cannot add quality back.'),
  wav: f('WAV', ['wav'], 'WAV is uncompressed audio, which makes it a safe choice for editing.', 'Expect roughly 10 MB per minute of stereo sound.'),
  m4a: f('M4A', ['m4a'], 'M4A is the AAC audio container used by Apple apps and voice memos.', 'Purchased files with DRM cannot be converted.'),
  flac: f('FLAC', ['flac'], 'FLAC compresses music without losing any detail.', 'Keep the FLAC as your master copy.'),
  ogg: f('OGG', ['ogg', 'oga'], 'OGG is an open audio container used by games and some messengers.', 'Some car stereos and phones skip OGG files entirely.'),
  mp4: f('MP4', ['mp4', 'm4v'], 'MP4 is the most widely supported video container.', 'Long videos take a while, because every frame is processed.'),
  mov: f('MOV', ['mov'], 'MOV is the QuickTime container that iPhones and Final Cut use.', 'Trim the clip first to save time.'),
  mkv: f('MKV', ['mkv'], 'MKV can hold many audio and subtitle tracks, but TVs often refuse it.', 'The first video and audio tracks are used.'),
  avi: f('AVI', ['avi'], 'AVI is an older Windows video container.', 'AVI files tend to be larger at the same quality.'),
  webm: f('WebM', ['webm'], 'WebM is an open video format built for browsers.', 'WebM encoding is slower than MP4.'),
};

const CATS = {
  edit: { name: 'Edit & sign PDF', path: '/edit-tools', blurb: 'Write on a PDF, fill in a form or add your signature.' },
  pages: { name: 'Organize pages', path: '/page-tools', blurb: 'Join, split, reorder, turn and trim PDF pages.' },
  secure: { name: 'Optimize & secure', path: '/optimize-tools', blurb: 'Shrink, lock, unlock and read PDF files.' },
  from: { name: 'Convert from PDF', path: '/convert-from-pdf', blurb: 'Turn a PDF into a document, image or ebook.' },
  to: { name: 'Convert to PDF', path: '/convert-to-pdf', blurb: 'Turn documents, images and ebooks into PDF.' },
  other: { name: 'Image, audio & video', path: '/media-tools', blurb: 'Convert and compress media files.' },
};
export { CATS };

const PAIRS = `word-pdf docx-pdf excel-pdf pptx-pdf csv-pdf rtf-pdf text-pdf html-pdf epub-pdf mobi-pdf azw3-pdf djvu-pdf xps-pdf
svg-pdf eps-pdf image-pdf jpg-pdf png-pdf webp-pdf heic-pdf avif-pdf tiff-pdf
pdf-word pdf-docx pdf-excel pdf-pptx pdf-text pdf-html pdf-epub pdf-mobi pdf-azw3 pdf-jpg pdf-png pdf-image pdf-webp pdf-tiff pdf-svg pdf-eps
word-jpg csv-excel epub-mobi jpg-png png-jpg png-webp webp-jpg webp-png heic-jpg heic-png avif-jpg avif-png gif-jpg gif-png svg-jpg svg-png
eps-jpg eps-png jfif-jpg jpeg-jpg mp3-wav wav-mp3 m4a-mp3 m4a-wav flac-mp3 ogg-mp3 mp4-mp3 mp4-wav mp4-avi mp4-mov mp4-webm
mov-mp4 mov-mp3 mov-wav mkv-mp4 mkv-mov mkv-mp3 avi-mp4 webm-mp4`.split(/\s+/);

const OFFICE = ['word', 'docx', 'excel', 'pptx'];
const conversions = PAIRS.map(p => {
  const [from, to] = p.split('-'), A = FORMATS[from];
  return { slug: `${from}-to-${to}`, cat: to === 'pdf' ? 'to' : from === 'pdf' ? 'from' : 'other',
    kind: 'server', op: 'convert', from, to, accept: A.ext, multiple: to === 'pdf' && A.ext.some(e => IMG.includes(e)) };
});

/** The visible text of a tool in one language. T translates an English string; conversions are built from templates. */
export function localize(x, T) {
  if (!x.from) return { name: T(x.name), title: T(x.title), desc: T(x.desc), intro: T(x.intro), steps: x.steps.map(s => T(s)), points: x.points.map(p => p.map(s => T(s))), faq: x.faq.map(p => p.map(s => T(s))) };
  const A = FORMATS[x.from], B = FORMATS[x.to], v = { a: T(A.name), b: T(B.name) };
  return {
    name: T('{a} to {b}', v), title: T('{a} to {b} Converter: Free, No Sign-Up', v),
    desc: `${T('Convert {a} to {b} online for free, with no account or watermark.', v)} ${T(B.about)}`,
    intro: `${T('Choose a {a} file and download it as {b}.', v)} ${T(A.about)}`,
    steps: [T('Choose your {a} file, or drop it on the box.', v), T('Press Convert and wait for the {b} version.', v), T('Download the result. The server copy is already gone.')],
    points: [[T('About {a}', v), T(A.about)], [T('Why {b}', v), T(B.about)], [T('Good to know'), T(A.tip)]],
    faq: [
      [T('How do I turn {a} into {b}?', v), `${T('Add the file above and press Convert.')} ${T(A.tip)}`],
      [T('Will the {b} file look the same?', v), x.from === 'pdf' && OFFICE.includes(x.to)
        ? T('Simple pages carry over well. Dense layouts, such as multi-column magazines, usually need some tidying afterwards.') : `${T(B.about)} ${T(B.tip)}`],
      [T('Which files does {a} to {b} accept?', v), T('Files ending in {ext}, up to 100 MB each.', { ext: A.ext.map(e => '.' + e).join(', ') })],
    ],
  };
}

const t = (slug, name, cat, kind, title, desc, intro, steps, points, faq, extra = {}) =>
  ({ slug, name, cat, kind, title, desc, intro, steps, points, faq, accept: ['pdf'], ...extra });
const LOCAL = ['Where does my file go?', 'Nowhere. This tool runs inside your browser, so the PDF is never uploaded.'];
const SERVER = ['What happens to my file?', 'It is sent to the server running this app, processed in a temporary folder, and deleted as soon as the response ends.'];

const special = [
  t('edit-pdf', 'Edit PDF', 'edit', 'editor', 'Edit PDF Online: Free Editor, No Sign-Up', 'Add and replace text, draw, highlight, insert images and fill forms in a PDF. Free, and it runs in your browser.',
    'Open a PDF and change it on the page: type, draw, highlight, cover, or add pictures.',
    ['Open a PDF.', 'Pick a tool and click on the page.', 'Press Download to save a new copy.'],
    [['Replace a line', 'Click existing text to cover it and type a new version in its place.'], ['Change your mind', 'Every change can be undone and redone.'], ['Many alphabets', 'Added text supports Latin letters with accents, Greek and Cyrillic. Chinese, Japanese, Korean, Thai, Arabic and Hebrew cannot be typed yet.']],
    [['Can I change text that is already in the PDF?', 'Yes. Choose Edit text and click a line. The old line is covered and your version is placed on top.'], ['Does whiteout remove the text underneath?', 'No. It hides it visually, but the text can still be extracted. Do not use it to redact secrets.'], LOCAL]),
  t('sign-pdf', 'Sign PDF', 'edit', 'editor', 'Sign PDF Online: Draw, Type or Upload', 'Put your signature on a PDF by drawing it, typing your name or uploading a picture. Free, with no account.',
    'Create a signature and place it exactly where the document needs it.',
    ['Open the document.', 'Draw, type or upload your signature.', 'Drag it into place and download.'],
    [['Three ways to sign', 'Use a finger, a keyboard or a scanned signature.'], ['Resize freely', 'Drag the corner until it fits the line.'], ['Add a date', 'Use the text tool for names and dates.']],
    [['Is this a digital certificate?', 'No. It is a visible signature image, not a certificate-based one. Check what the recipient requires.'], ['Can I sign on a phone?', 'Yes. The drawing box works with touch.'], LOCAL], { start: 'sign' }),
  t('annotate-pdf', 'Annotate PDF', 'edit', 'editor', 'Annotate PDF: Highlight, Draw and Comment', 'Mark up a PDF with highlights, freehand notes, arrows, shapes and text. Free and private in your browser.',
    'Review a document with highlights, arrows and notes.',
    ['Open the PDF.', 'Highlight or draw on any page.', 'Download the marked-up copy.'],
    [['Highlight passages', 'Drag over a passage to tint it without hiding the words.'], ['Point things out', 'Arrows, boxes and ellipses show exactly what you mean.'], ['Same on every viewer', 'Marks are part of the page, so everybody sees them.']],
    [['Can the recipient remove my notes?', 'Not easily. Marks are drawn into the page when you download.'], ['Can I pick colors?', 'Yes. Choose a color and size in the toolbar.'], LOCAL], { start: 'highlight' }),
  t('fill-pdf', 'Fill PDF form', 'edit', 'editor', 'Fill Out PDF Forms Online for Free', 'Type into PDF form fields, tick boxes and add text to flat forms. Free, with no upload and no account.',
    'Complete a form on screen instead of printing it.',
    ['Open the form.', 'Click a field and type, or place text anywhere.', 'Download the completed form.'],
    [['Real form fields', 'Text boxes, checkboxes and lists in the PDF become live inputs.'], ['Flat forms too', 'No fields? Place text, checks and crosses on top.'], ['Still editable', 'Form fields stay fillable in the downloaded copy.']],
    [['Why can I not click a field?', 'The form is probably a flat page. Use Add text to write on it.'], ['Can I sign the form too?', 'Yes. The Sign tool is in the same toolbar.'], LOCAL]),
  t('create-pdf', 'Create PDF', 'edit', 'editor', 'Create a PDF From Scratch Online', 'Start with a blank page, add text, pictures and shapes, then save a PDF. Free and in your browser.',
    'Start from an empty A4 page and build a document.',
    ['Start a blank page.', 'Add text, images and shapes.', 'Download your new PDF.'],
    [['Add pages', 'Insert more blank pages whenever you need them.'], ['Place pictures', 'JPG and PNG images can be dropped on the page.'], ['Keep going later', 'Open the saved PDF again in the editor.']],
    [['Which page size is used?', 'A4, 210 by 297 mm.'], ['Can I start from a Word file?', 'Yes. Convert it with Word to PDF, then open the result here.'], LOCAL], { blank: true }),
  t('organize-pdf', 'Organize PDF', 'pages', 'pages', 'Organize PDF: Reorder, Rotate, Delete Pages', 'See every page as a thumbnail, then drag, rotate, duplicate or delete. Free, and nothing is uploaded.',
    'Lay out all pages and put them in the right order.',
    ['Open a PDF.', 'Drag thumbnails, or use the buttons under each page.', 'Download the rearranged PDF.'],
    [['See before saving', 'Thumbnails show the result while you work.'], ['Insert blanks', 'Add an empty page for notes or double-sided printing.'], ['No quality change', 'Pages are moved, not re-rendered.']],
    [['Can I use the keyboard?', 'Yes. Each page has buttons to move it earlier or later.'], ['Can I delete every page?', 'No. A PDF needs at least one page.'], LOCAL]),
  t('rotate-pdf', 'Rotate PDF', 'pages', 'pages', 'Rotate PDF Pages and Save Them', 'Turn one page or all pages of a PDF by 90 degrees and save the change for good. Free, with no account.',
    'Fix sideways scans permanently, one page or all at once.',
    ['Open the PDF.', 'Turn single pages, or use Rotate all.', 'Download the corrected file.'],
    [['Stays rotated', 'The turn is stored in the file, unlike rotating in a viewer.'], ['Mix directions', 'Each page can have its own rotation.'], ['Nothing is lost', 'Text stays selectable after turning.']],
    [['Why does my viewer forget the rotation?', 'Most viewers turn only the view. This tool changes the file.'], ['Can I rotate by 45 degrees?', 'No. PDF pages turn in steps of 90 degrees.'], LOCAL]),
  t('delete-pdf-pages', 'Delete PDF pages', 'pages', 'pages', 'Delete Pages From a PDF for Free', 'Remove blank, duplicate or unwanted pages from a PDF by clicking on them. Free and private.',
    'Click the pages you do not want and save the rest.',
    ['Open the PDF.', 'Press Delete under each unwanted page.', 'Download the shorter PDF.'],
    [['Clean up scans', 'Drop the blank backs of double-sided scans.'], ['Share only what matters', 'Remove internal pages before sending.'], ['The original stays', 'You always download a new copy.']],
    [['Can I get a deleted page back?', 'Yes. Your original file is unchanged, so open it again.'], ['What if I need only a few pages?', 'Extract PDF pages is quicker for that.'], LOCAL]),
  t('crop-pdf', 'Crop PDF', 'pages', 'pages', 'Crop PDF Margins Online for Free', 'Trim the margins of every page in a PDF by setting how much to cut from each side. Free, with no upload.',
    'Cut wide margins so pages read better on small screens.',
    ['Open the PDF.', 'Enter how many points to trim from each side.', 'Download the cropped PDF.'],
    [['Exact values', 'Margins are in points: 72 points make an inch.'], ['All pages alike', 'The same trim applies throughout.'], ['Better on e-readers', 'Less margin means larger text.']],
    [['Is the cropped content deleted?', 'No. It is hidden outside the visible area, so do not rely on cropping for secrets.'], ['How many points are in a centimeter?', 'About 28.'], LOCAL], { crop: true }),
  t('merge-pdf', 'Merge PDF', 'pages', 'merge', 'Merge PDF Files Free, in Any Order', 'Combine several PDFs into one file, in the order you choose. Free, and the files never leave your browser.',
    'Add two or more PDFs, put them in order and save one file.',
    ['Add your PDFs.', 'Move them into order, or sort by name.', 'Press Merge and download.'],
    [['Any page size', 'A4, Letter and landscape pages can share one file.'], ['Add more anytime', 'Keep adding files until you merge.'], ['Original quality', 'Pages are copied as they are.']],
    [['How many files can I merge?', 'There is no fixed count. Each file can be up to 100 MB, and memory is the practical limit.'], ['Can I merge images too?', 'Turn them into a PDF with Image to PDF first.'], LOCAL], { multiple: true }),
  t('split-pdf', 'Split PDF', 'pages', 'split', 'Split PDF Into Separate Files Free', 'Break a PDF into parts of one or more pages and download them together as a ZIP. Free, with no account.',
    'Cut a long PDF into equal parts.',
    ['Open the PDF.', 'Choose how many pages go in each part.', 'Download a ZIP with all parts.'],
    [['Single pages', 'Use 1 to get one file per page.'], ['Even batches', 'Use a larger number for chapters or mailings.'], ['One download', 'All parts arrive in one ZIP.']],
    [['What if the pages do not divide evenly?', 'The last part is shorter.'], ['How do I get only pages 3 to 5?', 'Use Extract PDF pages.'], LOCAL]),
  t('extract-pdf-pages', 'Extract PDF pages', 'pages', 'extract', 'Extract Pages From a PDF for Free', 'Type page numbers such as 1,3-5 and save those pages as a new PDF. Free and processed in your browser.',
    'Pull selected pages into a new PDF.',
    ['Open the PDF.', 'Type the pages, for example 1,3-5.', 'Download the new PDF.'],
    [['Ranges and singles', 'Mix them freely, separated by commas.'], ['Your order', 'Pages come out in the order you type them.'], ['Smaller to send', 'Share one page instead of the whole report.']],
    [['Does it change my original?', 'No. A new file is created.'], ['Can I repeat a page?', 'Yes. List its number twice.'], LOCAL]),
  t('compress-pdf', 'Compress PDF', 'secure', 'server', 'Compress PDF: Make Files Smaller Free', 'Shrink a PDF for email or upload forms with three levels of compression. Free, with no account.',
    'Make a heavy PDF small enough to send.',
    ['Choose a PDF.', 'Pick a compression level.', 'Compare the sizes and download.'],
    [['Three levels', 'High is for email, Low is for printing.'], ['Best for scans', 'Files full of photos shrink the most.'], ['Never bigger', 'If nothing is gained, you get the original back.']],
    [['Why did my file barely shrink?', 'It is mostly text, which is already compact. Images are what can be reduced.'], ['Will it look blurry?', 'High compression lowers images to about 72 dpi. Choose Medium or Low for print.'], SERVER], { op: 'compress', level: true }),
  t('password-protect-pdf', 'Protect PDF', 'secure', 'server', 'Password Protect a PDF for Free', 'Lock a PDF with a password using 256-bit AES encryption. Free, and the password is never stored.',
    'Encrypt a PDF so only people with the password can open it.',
    ['Choose a PDF.', 'Type a password twice.', 'Download the locked copy.'],
    [['Strong encryption', 'AES with a 256-bit key.'], ['Opens anywhere', 'Current PDF readers ask for the password.'], ['Nothing is kept', 'Neither the file nor the password stays on the server.']],
    [['What if I forget the password?', 'Nobody can recover it, so store it in a password manager.'], ['How long should it be?', 'A phrase of four or more random words is a good start.'], SERVER], { op: 'protect', password: 2 }),
  t('unlock-pdf', 'Unlock PDF', 'secure', 'server', 'Unlock PDF: Remove a Known Password', 'Save a copy of a PDF without its password, when you know the password. Free, with no account.',
    'Stop typing the same password every time you open your own file.',
    ['Choose the locked PDF.', 'Enter its password.', 'Download an unlocked copy.'],
    [['For your own files', 'You need the password; it is never guessed.'], ['Ready for other tools', 'Unlocked files can be merged, edited and converted.'], ['Same content', 'Only the lock is removed.']],
    [['Can you open a file if I forgot the password?', 'No. This tool does not break passwords.'], ['Is removing a password allowed?', 'Only do it with documents you have the right to change.'], SERVER], { op: 'unlock', password: 1 }),
  t('pdf-ocr', 'OCR PDF', 'secure', 'server', 'OCR PDF: Make Scans Searchable Free', 'Recognize text in scanned PDFs and photos in 25 languages, then search and copy it. Free, with no account.',
    'Turn a picture of text into text you can search and copy.',
    ['Choose a scan or photo.', 'Pick the language and the output.', 'Download a searchable PDF or a text file.'],
    [['Looks the same', 'The text layer sits invisibly behind the scan.'], ['Two outputs', 'Get a searchable PDF or plain text.'], ['Needed for AI tools', 'Summaries and translation work only on real text.']],
    [['How accurate is it?', 'Clean scans at 300 dpi work best. Handwriting is unreliable.'], ['Which languages are supported?', 'The 25 languages this site is available in, from English and Vietnamese to Chinese, Arabic and Thai.'], SERVER], { op: 'ocr', ocr: true, accept: ['pdf', ...IMG] }),
  t('image-to-text', 'Image to text', 'secure', 'server', 'Image to Text: Copy Words From a Photo', 'Read the text in a photo or screenshot and save it as a text file. 25 languages. Free.',
    'Get the words out of a picture without retyping them.',
    ['Choose a picture.', 'Pick the language.', 'Download the text.'],
    [['Screenshots', 'Crisp screen text is recognized very reliably.'], ['Receipts and signs', 'Take the photo straight on, in good light.'], ['Plain output', 'Paste the text anywhere.']],
    [['Why is the text garbled?', 'The photo may be blurred or tilted. Try again closer and straighter.'], ['Can it keep the layout?', 'No. Use OCR PDF for a searchable copy that looks like the original.'], SERVER], { op: 'ocr', ocr: 'txt', accept: IMG }),
  t('pdf-summarizer', 'Summarize PDF', 'secure', 'server', 'AI PDF Summarizer and Q&A', 'Get the main points of a PDF, or ask a question about it, with PaperKit AI. A few free uses every day.',
    'Read the key points first, then ask about details.',
    ['Choose a PDF.', 'Leave the question empty for a summary, or ask something.', 'Read the answer on this page.'],
    [['Based on your document', 'Answers are drawn from the text you supply.'], ['Ask anything', 'For example: what are the payment terms?'], ['A few free uses a day', 'Each browser gets a small number of free AI requests every day.']],
    [['Is the document shared?', 'Yes, once you agree. Its text is sent to the AI providers behind PaperKit AI to create the answer. Privacy lists them.'], ['Can I trust the answer?', 'Check important facts in the document. AI can be wrong.'], ['Does it read scans?', 'Not directly. Run OCR PDF first.']], { op: 'ai', ai: 'ask' }),
  t('translate-pdf', 'Translate PDF', 'secure', 'server', 'Translate PDF Text With AI', 'Translate the text of a PDF into another language with PaperKit AI. A few free uses every day.',
    'Read a foreign document in your own language.',
    ['Choose a PDF.', 'Type the language you want.', 'Read or copy the translation.'],
    [['Whole sentences', 'Context is taken into account, not word by word.'], ['Any major language', 'Type its name, such as Spanish or Vietnamese.'], ['Plain text', 'The page design is not recreated.']],
    [['Is the document shared?', 'Yes, once you agree. Its text is sent to the AI providers behind PaperKit AI to translate it. Privacy lists them.'], ['Does it keep the layout?', 'No. You receive text only.'], ['Is it good enough for legal use?', 'No. Use a certified translator for that.']], { op: 'ai', ai: 'translate' }),
  t('compress-images', 'Compress image', 'other', 'server', 'Compress Images Online for Free', 'Make JPG, PNG and WebP pictures smaller for websites and email. Free, with three quality levels.',
    'Cut the size of a picture without changing its dimensions.',
    ['Choose an image.', 'Pick a compression level.', 'Compare sizes and download.'],
    [['Same dimensions', 'Width and height do not change.'], ['Private details removed', 'Camera data such as location is stripped.'], ['Never bigger', 'You get the original if nothing is saved.']],
    [['Which formats work?', 'JPG, PNG and WebP.'], ['Why is my PNG still large?', 'PNG is lossless. Convert photos to JPG or WebP instead.'], SERVER], { op: 'compress', level: true, accept: ['jpg', 'jpeg', 'png', 'webp'] }),
  t('compress-video', 'Compress video', 'other', 'server', 'Compress Video Files for Free', 'Reduce the size of MP4, MOV, MKV, AVI and WebM videos up to 100 MB. Free, and saved as MP4.',
    'Make a clip small enough to share.',
    ['Choose a video.', 'Pick a compression level.', 'Download the MP4.'],
    [['Plays anywhere', 'The result is H.264 video in an MP4.'], ['Your choice', 'High saves the most; Low looks best.'], ['Sound included', 'Audio is kept at 128 kbit/s.']],
    [['How long does it take?', 'It depends on length and resolution. Jobs stop after five minutes.'], ['What is the size limit?', '100 MB per video.'], SERVER], { op: 'compress', level: true, accept: ['mp4', 'mov', 'mkv', 'avi', 'webm'] }),
];

export const TOOLS = [...special, ...conversions].map(x => Object.assign(x, localize(x, fill)));
export const bySlug = new Map(TOOLS.map(x => [x.slug, x]));
export const MAX = 100 * 1024 * 1024;
