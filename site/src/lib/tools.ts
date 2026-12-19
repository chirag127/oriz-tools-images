/** The single list of image tools. Pages, sidebar, hub and related links all read it. */

export interface ToolStep {
  title: string;
  text: string;
}
export interface ToolFaq {
  question: string;
  answer: string;
}
export interface ImageTool {
  slug: string;
  name: string;
  tagline: string;
  /** SEO title, under about 60 characters. */
  title: string;
  /** SEO description, under about 160 characters. */
  description: string;
  steps: readonly ToolStep[];
  faqs: readonly ToolFaq[];
  related: readonly string[];
  /** True when the tool downloads a model or language data once. */
  needsNetwork?: boolean;
}

const stay = 'Your image is processed in your browser. Nothing is uploaded.';

export const IMAGE_TOOLS: readonly ImageTool[] = [
  {
    slug: 'compress',
    name: 'Compress image',
    tagline: 'Make JPG, PNG and WebP files smaller. Batch supported.',
    title: 'Compress image online, free and private | ORIZ',
    description:
      'Compress JPG, PNG and WebP images in your browser. Pick a quality, see the saving, download one file or a ZIP. Free and nothing is uploaded.',
    steps: [
      { title: 'Add images', text: 'Drop one or more images, paste from the clipboard, or choose files.' },
      { title: 'Pick quality', text: 'Lower quality gives a smaller file. 70 to 80 is a good balance for photos.' },
      { title: 'Download', text: 'Save each result, or download all of them as one ZIP.' },
    ],
    faqs: [
      {
        question: 'Are my images uploaded?',
        answer: `No. ${stay} You can turn off the network after the page loads and it still works.`,
      },
      {
        question: 'Why did my PNG get bigger?',
        answer:
          'PNG is lossless, so quality does not apply to it. Choose WebP or JPEG as the output to get a much smaller file.',
      },
      {
        question: 'Does compression remove EXIF data?',
        answer: 'Yes. Each image is redrawn and saved again, so camera and location data is dropped.',
      },
      {
        question: 'How many images can I compress at once?',
        answer:
          'There is no fixed limit. The limit is your device memory. Very large batches are easier in groups of 20 to 30.',
      },
    ],
    related: ['compress-to-kb', 'resize', 'convert', 'exif'],
  },
  {
    slug: 'compress-to-kb',
    name: 'Compress image to a size in KB',
    tagline: 'Hit an exact limit such as 50 KB, 100 KB or 200 KB for forms and uploads.',
    title: 'Compress image to 20 KB, 50 KB, 100 KB or 200 KB | ORIZ',
    description:
      'Reduce a photo to a target size in KB or MB for exam forms, visa and job portals. Runs in your browser. Free, private, no sign up.',
    steps: [
      { title: 'Add one image', text: 'Choose the photo or signature you need to shrink.' },
      { title: 'Enter the target', text: 'Type the size limit, for example 100 KB. Pick a preset or your own number.' },
      { title: 'Download', text: 'The tool searches for the best quality that fits under your limit.' },
    ],
    faqs: [
      {
        question: 'How does it reach the target size?',
        answer:
          'It tries many quality levels and finds the highest one that fits. If the file is still too large at the lowest quality, it also shrinks the pixel size step by step.',
      },
      {
        question: 'The result is smaller than my target. Is that fine?',
        answer: 'Yes. Portals usually set a maximum. The tool keeps the best quality that stays under it.',
      },
      {
        question: 'Can it reach 20 KB for a signature?',
        answer:
          'Usually yes. Signatures are simple, so they compress very well. A detailed photo may need to lose some pixels first.',
      },
      {
        question: 'Is my photo sent anywhere?',
        answer: stay,
      },
    ],
    related: ['compress', 'resize', 'passport-photo', 'crop'],
  },
  {
    slug: 'resize',
    name: 'Resize image',
    tagline: 'Change width and height in pixels or by percent. Keep the shape or not.',
    title: 'Resize image online by pixels or percent | ORIZ',
    description:
      'Resize images to exact pixels or a percentage in your browser. Keep the aspect ratio, pick the format, and download. Free and private.',
    steps: [
      { title: 'Add an image', text: 'Drop a file or paste a screenshot.' },
      { title: 'Set the size', text: 'Type a width, a height, or a percent. Keep the lock on to avoid stretching.' },
      { title: 'Download', text: 'Choose JPG, PNG or WebP and save the resized image.' },
    ],
    faqs: [
      {
        question: 'Will resizing reduce quality?',
        answer: 'Making an image smaller keeps it sharp. Making it larger cannot add detail, so it can look soft.',
      },
      {
        question: 'How do I resize without stretching?',
        answer: 'Keep "Lock aspect ratio" on and fill only the width or only the height. The other side follows.',
      },
      {
        question: 'Can I resize many images?',
        answer: 'This tool handles one image at a time. For many files at one quality, use Compress image.',
      },
      {
        question: 'Is there an upload?',
        answer: stay,
      },
    ],
    related: ['compress', 'crop', 'compress-to-kb', 'convert'],
  },
  {
    slug: 'crop',
    name: 'Crop image',
    tagline: 'Crop to a ratio such as 1:1, 4:3 or 16:9, or to exact pixels.',
    title: 'Crop image online, free | ORIZ',
    description:
      'Crop photos to square, 4:3, 16:9 or any size right in your browser. Move and zoom the crop, then download. Free and private.',
    steps: [
      { title: 'Add an image', text: 'Drop a file or paste from the clipboard.' },
      {
        title: 'Choose a shape',
        text: 'Pick a ratio, then use zoom and the position sliders. Or choose Free and type exact pixels.',
      },
      { title: 'Download', text: 'Save the cropped image as JPG, PNG or WebP.' },
    ],
    faqs: [
      {
        question: 'Can I crop to a square for social media?',
        answer: 'Yes. Choose 1:1. Use 4:5 for portrait posts and 16:9 for wide video thumbnails.',
      },
      {
        question: 'Does cropping lower the quality?',
        answer:
          'The pixels you keep are not changed. Saving as PNG is lossless. JPG and WebP use the quality you choose.',
      },
      {
        question: 'How do I crop to exact pixels?',
        answer: 'Choose Free, then type the left, top, width and height in pixels.',
      },
      {
        question: 'Is my image uploaded?',
        answer: stay,
      },
    ],
    related: ['resize', 'rotate', 'passport-photo', 'add-text'],
  },
  {
    slug: 'convert',
    name: 'Convert image',
    tagline: 'Convert between JPG, PNG, WebP, AVIF and HEIC (iPhone photos).',
    title: 'Convert HEIC, JPG, PNG, WebP, AVIF online | ORIZ',
    description:
      'Convert images between JPG, PNG, WebP and AVIF, and open HEIC photos from iPhone. Batch and ZIP download. Free, private, in your browser.',
    steps: [
      { title: 'Add images', text: 'Drop JPG, PNG, WebP, AVIF or HEIC files. You can add many at once.' },
      { title: 'Pick the format', text: 'Choose JPG, PNG, WebP or AVIF as the output.' },
      { title: 'Download', text: 'Save each file or all of them in one ZIP.' },
    ],
    faqs: [
      {
        question: 'Can I open HEIC photos from my iPhone?',
        answer: 'Yes. HEIC and HEIF files are decoded in your browser and converted to the format you choose.',
      },
      {
        question: 'What happens to transparency?',
        answer: 'PNG, WebP and AVIF keep it. JPG has no transparency, so it is filled with white.',
      },
      {
        question: 'Why is AVIF missing in my browser?',
        answer:
          'Not every browser can save AVIF yet. If yours cannot, the tool tells you and you can pick WebP instead.',
      },
      {
        question: 'Are files uploaded?',
        answer: stay,
      },
    ],
    related: ['compress', 'resize', 'exif', 'favicon'],
  },
  {
    slug: 'passport-photo',
    name: 'Passport photo maker',
    tagline: 'Crop to passport and visa sizes and print several on one 4 x 6 inch sheet.',
    title: 'Passport size photo maker online | ORIZ',
    description:
      'Make passport and visa photos in your browser. Pick a size, position your face, and download a single photo or a ready to print 4x6 sheet.',
    steps: [
      { title: 'Add a photo', text: 'Use a front facing photo with a plain, light background and even light.' },
      { title: 'Choose the size', text: 'Pick the country size, then zoom and move so the face sits in the middle.' },
      { title: 'Download', text: 'Save one photo, or the 4 x 6 inch sheet to print at a photo shop.' },
    ],
    faqs: [
      {
        question: 'Which sizes are supported?',
        answer:
          'Common sizes: 35 x 45 mm, 51 x 51 mm (2 x 2 inch), 33 x 48 mm, 50 x 70 mm and 25 x 35 mm. Rules differ by office, so check the one that asks for your photo.',
      },
      {
        question: 'Does this tool change the background?',
        answer: 'It does not. Use Remove background first, then bring the result here if you need a plain background.',
      },
      {
        question: 'What DPI should I choose?',
        answer: '300 DPI is the usual print standard. Some online portals ask for 600 DPI.',
      },
      {
        question: 'Is my photo private?',
        answer: stay,
      },
    ],
    related: ['remove-background', 'compress-to-kb', 'crop', 'resize'],
  },
  {
    slug: 'remove-background',
    name: 'Remove background',
    tagline: 'Cut out the subject and get a transparent PNG. Runs on your device.',
    title: 'Remove image background online, free | ORIZ',
    description:
      'Remove the background from a photo and download a transparent PNG. An AI model runs in your browser, so the image stays on your device.',
    steps: [
      { title: 'Add a photo', text: 'Photos with a clear subject work best, such as people, products and pets.' },
      {
        title: 'Wait a moment',
        text: 'The first run downloads a model of about 40 to 80 MB. Your browser keeps it for next time.',
      },
      { title: 'Download', text: 'Save a transparent PNG, or choose a solid colour behind the subject.' },
    ],
    faqs: [
      {
        question: 'Is the image uploaded to a server?',
        answer:
          'No. The model runs in your browser. The only network use is a one time download of the model files, which are open source.',
      },
      {
        question: 'Why is the first run slow?',
        answer: 'The model must download first. After that it loads from your browser cache and starts much faster.',
      },
      {
        question: 'Can I use the result for products or ID photos?',
        answer:
          'Yes. Pick a white or coloured background for marketplace listings, or keep it transparent for design work.',
      },
      {
        question: 'It missed some hair or edges. What can I do?',
        answer: 'Try a larger photo with good light and a clear contrast between the subject and the background.',
      },
    ],
    related: ['passport-photo', 'crop', 'resize', 'add-text'],
    needsNetwork: true,
  },
  {
    slug: 'exif',
    name: 'Remove EXIF data',
    tagline: 'See the hidden data in your photos and strip it before you share.',
    title: 'Remove EXIF and GPS data from photos | ORIZ',
    description:
      'Check a photo for GPS location, camera model and date, then remove all metadata in your browser. JPEG files are cleaned without quality loss.',
    steps: [
      { title: 'Add photos', text: 'Drop one or more photos. The tool shows what hidden data each one holds.' },
      { title: 'Review', text: 'Look for GPS location, camera make and model, software and date taken.' },
      {
        title: 'Download clean copies',
        text: 'JPEG files are cleaned without re-compressing. Other formats are saved again without metadata.',
      },
    ],
    faqs: [
      {
        question: 'What is EXIF data?',
        answer:
          'Information stored inside a photo file. It can include the exact GPS place, the phone or camera model, the date and time, and the editing software.',
      },
      {
        question: 'Does cleaning a JPEG reduce quality?',
        answer:
          'No. The tool removes metadata blocks and leaves the picture data as it is. The colour profile is kept.',
      },
      {
        question: 'What about PNG and WebP?',
        answer: 'They are redrawn and saved again, which drops all metadata. WebP and PNG use the quality you pick.',
      },
      {
        question: 'Do social apps remove EXIF for me?',
        answer:
          'Many do, but not all, and sending a photo by email or chat as a file usually keeps it. Cleaning first is safer.',
      },
    ],
    related: ['compress', 'convert', 'resize', 'rotate'],
  },
  {
    slug: 'ocr',
    name: 'Image to text (OCR)',
    tagline: 'Read text from photos and scans in English, Hindi and more.',
    title: 'Image to text converter (OCR) online | ORIZ',
    description:
      'Extract text from a photo or screenshot with OCR in your browser. English, Hindi and 12 more languages. Copy or download the text. Private.',
    steps: [
      {
        title: 'Add an image',
        text: 'Use a sharp, straight photo or a screenshot. Higher contrast gives better results.',
      },
      {
        title: 'Pick the language',
        text: 'Choose the language of the text. The language data downloads once and is cached.',
      },
      { title: 'Copy the text', text: 'Edit the result if needed, then copy it or save it as a .txt file.' },
    ],
    faqs: [
      {
        question: 'Does my image leave the device?',
        answer:
          'No. Recognition runs in your browser. Only the open source engine and the language data are downloaded the first time.',
      },
      {
        question: 'Which languages work?',
        answer:
          'English, Hindi, Bengali, Marathi, Tamil, Telugu, Kannada, Malayalam, Gujarati, Punjabi, Urdu, Spanish, French and German.',
      },
      {
        question: 'Why is the text wrong in places?',
        answer:
          'OCR struggles with blur, tilt, low contrast and handwriting. Rotate and crop the image first, then try again.',
      },
      {
        question: 'Can I scan a PDF?',
        answer: 'Use the PDF tools to turn pages into images first, then run them through this tool.',
      },
    ],
    related: ['rotate', 'crop', 'compress', 'qr'],
    needsNetwork: true,
  },
  {
    slug: 'rotate',
    name: 'Rotate and flip image',
    tagline: 'Turn images by 90 degrees or any angle. Flip left to right or top to bottom.',
    title: 'Rotate and flip image online | ORIZ',
    description:
      'Rotate photos 90, 180 or any angle and flip them horizontally or vertically in your browser. Free, fast and private.',
    steps: [
      { title: 'Add an image', text: 'Drop a file or paste from the clipboard.' },
      { title: 'Rotate or flip', text: 'Use the buttons for 90 degree turns, flips, or the slider for any angle.' },
      { title: 'Download', text: 'Save the result as JPG, PNG or WebP.' },
    ],
    faqs: [
      {
        question: 'Why does my photo show sideways?',
        answer:
          'Some cameras save a rotation note instead of turning the pixels. This tool applies it, then you can fix it with one click.',
      },
      {
        question: 'What happens to the corners at odd angles?',
        answer: 'The canvas grows to fit the whole picture. The new corners are transparent in PNG and white in JPG.',
      },
      {
        question: 'Is the quality kept?',
        answer: 'Turns by 90 degrees keep every pixel. PNG output is lossless.',
      },
      {
        question: 'Is the file uploaded?',
        answer: stay,
      },
    ],
    related: ['crop', 'resize', 'add-text', 'convert'],
  },
  {
    slug: 'add-text',
    name: 'Add text to image (meme maker)',
    tagline: 'Put top and bottom captions on any picture in classic meme style.',
    title: 'Meme maker, add text to image online | ORIZ',
    description:
      'Add text to a photo or make a meme with top and bottom captions. Pick size, colour and outline. Free, no watermark, nothing uploaded.',
    steps: [
      { title: 'Add a picture', text: 'Use any image. Wide images work best for memes.' },
      { title: 'Type your text', text: 'Fill the top and bottom captions, then adjust size, colour and outline.' },
      { title: 'Download', text: 'Save the finished picture as PNG or JPG. There is no watermark.' },
    ],
    faqs: [
      {
        question: 'Is there a watermark?',
        answer: 'No. The picture you download has only your text.',
      },
      {
        question: 'Why does the text have an outline?',
        answer: 'The black outline keeps white text readable on both light and dark pictures. You can set it to zero.',
      },
      {
        question: 'Can I use my own font?',
        answer: 'This version uses a bold system font so that the result looks the same everywhere.',
      },
      {
        question: 'Is the image uploaded?',
        answer: stay,
      },
    ],
    related: ['crop', 'resize', 'rotate', 'compress'],
  },
  {
    slug: 'qr',
    name: 'QR code maker and scanner',
    tagline: 'Make QR codes for links, Wi-Fi, UPI, contacts and more. Scan from a photo or camera.',
    title: 'QR code generator and scanner, free | ORIZ',
    description:
      'Create QR codes for URLs, Wi-Fi, UPI payments, email, SMS and contacts, with colours and error correction. Scan QR codes from a photo or camera.',
    steps: [
      { title: 'Pick a type', text: 'Choose text, link, Wi-Fi, contact, UPI, email or SMS and fill the fields.' },
      { title: 'Style it', text: 'Set the size, colours and error correction. Keep strong contrast so it scans well.' },
      {
        title: 'Download or scan',
        text: 'Save a PNG or SVG. Use the Scan tab to read a code from an image or the camera.',
      },
    ],
    faqs: [
      {
        question: 'Do these QR codes expire?',
        answer:
          'No. The data is stored inside the code itself. There is no redirect service, so it works as long as the content is valid.',
      },
      {
        question: 'How do I make a UPI payment QR?',
        answer:
          'Choose UPI, enter your UPI ID and name, and an amount if you want it fixed. Test it with your payment app before you print.',
      },
      {
        question: 'Which error correction level should I use?',
        answer: 'Use M for normal use. Use Q or H if the code may get dirty or if you plan to put a logo on top.',
      },
      {
        question: 'Does the scanner upload my image or camera feed?',
        answer: 'No. Decoding happens in your browser. The camera feed is never sent anywhere.',
      },
    ],
    related: ['favicon', 'compress', 'crop', 'ocr'],
  },
  {
    slug: 'qr-scan',
    name: 'QR code scanner',
    tagline: 'Read a QR code from a photo, a screenshot or your camera.',
    title: 'QR code scanner online, free | ORIZ',
    description:
      'Scan a QR code from an image or your camera. See links, Wi-Fi details, UPI and contacts. Decoding runs in your browser.',
    steps: [
      { title: 'Add an image', text: 'Drop a photo or screenshot that has a QR code, or press Scan with camera.' },
      { title: 'Let it decode', text: 'The code is read in your browser. Hold the camera steady and close to the code.' },
      { title: 'Use the result', text: 'Copy the text, open a web link, or read the Wi-Fi network and password.' },
    ],
    faqs: [
      {
        question: 'Is my image or camera feed uploaded?',
        answer: 'No. Decoding happens in your browser. The image and camera feed never leave your device.',
      },
      {
        question: 'Why is no QR code found?',
        answer: 'Use a sharper, closer image with good light. Make sure the whole code and its quiet border are visible.',
      },
      {
        question: 'Is it safe to open the link?',
        answer: 'The Open link button only appears for http and https links. Check the address before you open it.',
      },
      {
        question: 'Can it read Wi-Fi QR codes?',
        answer: 'Yes. It shows the network name, password and security type from a Wi-Fi QR code.',
      },
    ],
    related: ['qr', 'ocr', 'crop', 'rotate'],
  },
  {
    slug: 'favicon',
    name: 'Favicon maker',
    tagline: 'Turn one image into favicon.ico and all the PNG sizes a website needs.',
    title: 'Favicon generator, make favicon.ico from image | ORIZ',
    description:
      'Make favicon.ico, Apple touch icon and Android icons from one image. Download a ZIP with the HTML snippet and web manifest. Free and private.',
    steps: [
      { title: 'Add a square logo', text: 'A square PNG of 512 x 512 pixels or more works best.' },
      { title: 'Check the preview', text: 'See the icon at 16, 32, 48, 180, 192 and 512 pixels.' },
      {
        title: 'Download the ZIP',
        text: 'It has favicon.ico, the PNG files, a web manifest and the HTML lines to paste in your head tag.',
      },
    ],
    faqs: [
      {
        question: 'Which sizes are included?',
        answer:
          '16, 32 and 48 pixels inside favicon.ico, plus PNG files at 16, 32, 48, 180 (Apple), 192 and 512 (Android and PWA).',
      },
      {
        question: 'My image is not square. What happens?',
        answer: 'It is cropped to a centered square. Crop it yourself first if you want a different part.',
      },
      {
        question: 'Where do I put the files?',
        answer: 'Put them in the root folder of your site and paste the HTML lines into the head of your pages.',
      },
      {
        question: 'Is my logo uploaded?',
        answer: stay,
      },
    ],
    related: ['resize', 'convert', 'qr', 'crop'],
  },
];

export function getTool(slug: string): ImageTool {
  const tool = IMAGE_TOOLS.find(t => t.slug === slug);
  if (!tool) throw new Error(`Unknown image tool: ${slug}`);
  return tool;
}

export function toolHref(slug: string): string {
  return `/tools/images/${slug}/`;
}

export function relatedFor(tool: ImageTool): { name: string; tagline: string; href: string }[] {
  return tool.related.map(slug => {
    const t = getTool(slug);
    return { name: t.name, tagline: t.tagline, href: toolHref(slug) };
  });
}
