const privacy = ['Does InkLift upload my files?', 'Your files stay in this browser tab. InkLift processes the pixels on your device and keeps no file history. Downloads and clipboard copies stay on your device after you close the tab.']
const ink = ['What if a line crosses the signature?', 'A printed line, stamp or date can look like ink. Crop away marks outside your handwriting. If a line crosses a stroke, try another copy or sign a blank piece of paper.']
const use = ['Can InkLift sign a document for me?', 'InkLift saves a picture of handwriting. It cannot verify identity or create a cryptographic signature. Only use your own signature or one you have permission to process.']
const files = ['What images can I use?', 'Choose a JPG, PNG or WebP up to 20 MB. InkLift resizes large photos to a maximum of 4,096 pixels on the longest side and about 10 million pixels in total.']
const pass = ['When would I use a Day Pass?', 'You can always pick any PDF page, crop a signature and download it for free. Batch extraction looks for several signatures at once and bundles your selections into a ZIP. Try it for free during preview. The planned price is $2.99 for 24 hours.']
module.exports = [
  {
    id:'home', slug:'', nav:'Image extractor',
    questions:'Signature extractor FAQ',cta:'Turn your signature into a transparent PNG',
    closing:'Start with your own photo or PDF, or try a sample first. Your file stays on this device.',
    title:'Extract Signature from Image – Free Signature Extractor',
    h1:'Free Signature Extractor',
    description:'Extract a signature from an image or scan online for free. Crop, adjust the ink and download a transparent PNG or white JPG. No sign-up or watermark.',
    intro:'Extract a signature from an image or scan. Crop the ink and save a transparent PNG for free.',
    faq:[
      ['How do I extract my signature from an image?', 'Upload a photo or paste a screenshot. Crop the image around your handwriting, slide the divider to check the strokes, then choose Download PNG. Use Save JPG if you need a white background.'],
      ['Can I use this signature extractor online for free?', 'Yes. You can crop and download signatures one at a time for free, without an account or watermark.'],
      ['How do I crop a signature from an image?', 'Choose Crop, drag around just the ink and select Apply. Turn off Auto-crop to keep the extra space inside the selection. Choose Redraw to start again from the original.'],
      ['Can I scan a signature with my phone?', 'Photograph plain paper in even daylight. Open the photo here, try the Photo setting and compare the thinnest strokes with the original before downloading.'],
      privacy, files,
      ['Can I use a scanned PDF?', 'Yes. <a href="extract-signature-from-pdf/">Open your PDF</a>, choose the page with your signature and draw a box around the ink. You can also paste a screenshot here.'],
      ['Why do the thin strokes disappear?', 'Lower Background cleanup until the pen tips reappear. Raise Ink strength a little, then zoom in to check the smallest loops. Turn off Auto-crop if you need more space at the edges.'],
      pass, ink, use
    ]
  },
  {
    id:'pdf',slug:'extract-signature-from-pdf/',nav:'PDF extractor',
    questions:'PDF extraction FAQ',cta:'Choose the page you signed',
    closing:'Open a PDF or practice on page 2 of the sample. Your original document stays intact.',
    title:'Extract Signature from PDF Free – Save as PNG | InkLift',
    h1:'Extract Signature from PDF',
    description:'Pick the page you signed, select your handwriting and save a transparent PNG or white JPG for free. The PDF stays on your device and the original is unchanged.',
    intro:'Choose any page and crop your signature for free. No page fees or watermarks.',
    faq:[
      ['Is it free to extract a signature from a long PDF?', 'Yes. You can open a PDF up to 20 MB and jump straight to any page. A signature on page 20 is just as free to extract as one on page 1. Use Change page to select another.'],
      ['Can I extract a signature from a scanned PDF?', 'Yes. InkLift renders the page as an image so you can select handwriting even if you cannot select text. A sharper scan gives you more detail to work with.'],
      ['Which PDF files can I open?', 'Choose a PDF up to 20 MB in a modern browser. For a password-protected document, open it yourself in a trusted viewer and paste a screenshot into the <a href="../">image extractor</a>.'],
      ['How do I choose another page?', 'Use the page arrows or type a page number in the selection window. After applying a crop, use Change page to return to the same document. Reset only restores the last selection.'],
      ['Does this change the original PDF?', 'No. You receive a separate PNG or JPG. The original document stays intact. You can insert the saved image into a document editor.'],
      ['Can I export a digital signature certificate?', 'InkLift extracts visible handwriting only. Certificate data, signing keys, verification status and timestamps are outside the image.'],
      privacy, pass, ink, use
    ]
  },
  {
    id:'remover',slug:'signature-background-remover/',nav:'Background remover',
    questions:'Background removal FAQ',cta:'Save just the ink',
    closing:'Check the edges against a colored background, then download your transparent PNG for free.',
    title:'Signature Background Remover – Free PNG Export | InkLift',
    h1:'Signature Background Remover',
    description:'Remove the background from your signature for free. Clean up paper shadows, keep fine strokes and download a transparent PNG without registration or watermarks.',
    intro:'Choose a paper type to remove shadows, then check for stray marks on a colored background.',
    faq:[
      ['Is the signature background remover free?', 'Yes. Upload a photo, adjust the ink and download your signature as many times as you like. No account, payment or watermark.'],
      ['How do I remove the background on my phone?', 'Choose a photo from your gallery, then zoom in to check the handwriting. Use Download Transparent PNG and select the saved file when you attach it to your form.'],
      ['Why does my PNG look white?', 'Some viewers show transparent pixels on a white page. Select Result and try the mint or lilac preview in the editor. If a white box appears, check that the file extension is .png and export again.'],
      ['Can I keep blue ink?', 'Choose Blue, Navy or a custom shade. InkLift applies one color to all strokes. To match a particular pen, compare your chosen color with the original.'],
      ['How do I clean up a signature online?', 'Choose Faint ink for a pale scan or Speckles for scattered dots. Check the loops and pen tips against the original. Cleanup cannot restore strokes missing from the photo.'],
      ['Will the colored paper or signature line appear in the PNG?', 'No. Those controls let you check the gaps around the letters. Only the ink is saved in the transparent PNG.'],
      files, privacy, pass, ink, use
    ]
  }
]

