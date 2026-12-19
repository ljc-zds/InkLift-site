# InkLift signature extractor

[Open the editor](./#tool) · [Background remover](./signature-background-remover/) · [Scan and crop](./#scan) · [See examples](./#examples)

InkLift removes a light paper background from a photo or scan of handwriting. It estimates the local paper brightness and converts the contrast of each stroke to opacity. The output is a single ink color that you can change.

## Signature tools

- [Free signature extractor](./) — Extract a signature from an image or scan, crop the handwriting and download a PNG or JPG.
- [PDF extractor](./extract-signature-from-pdf/) — Select any page or try a batch of PDFs.
- [Signature background remover](./signature-background-remover/) — Clear shadows, clean up faint ink and check transparency.
- [Photo and crop example](./#scan) — Practice on a photograph before using your own file.

## How to extract a signature from an image

1. Write your own signature in dark ink on plain paper. Photograph it in even light.
2. Choose Extract Signature, drag a file onto the page or paste an image. For PDF files, use the [PDF guide](./extract-signature-from-pdf/).
3. If the photo contains other marks, rotate it as needed, choose Crop, drag a rectangle around the signature and select Apply.
4. Slide the divider to compare the source with the result. Zoom in and drag to inspect the edges. Lower Background cleanup to keep faint strokes, or raise it to remove specks. Adjust Ink strength and Edge smoothing. Choose a preset or a custom ink color.
5. Use Download PNG for transparency, Copy image for a compatible editor, or Save JPG for a white background. Auto-crop trims spare space at export. Turn it off to retain the working frame. Reset restores the original import and default settings.

## How to extract a signature from a PDF

Open a PDF of up to 20 MB in the [editor](./#tool). Choose a page and drag around your handwriting. Select Use selection to open that crop in the editor. Change page returns to the document. InkLift renders the selected area as pixels and leaves your original file alone. For password-protected documents, use a screenshot from your own viewer.

## Batch extraction

Select Batch extraction and choose several PDF or image files. Review possible signatures and uncheck unwanted crops before downloading the ZIP. Detection works best on isolated, connected handwriting. Scanned text and lines can produce extra results. For a missed signature, open the original in the free editor and select the area by hand.

## Limits and troubleshooting

- The manual editor accepts one JPG, PNG or WebP at a time up to 20 MB. The working image is limited to 4,096 pixels on its longest side and approximately 10 million pixels.
- The checkered preview shows transparency. Only the ink is saved in the PNG. If your viewer shows white, insert the PNG over a colored area to check it.
- Other text, ruled lines, stamps and deep shadows may also be detected as ink. Crop first or use a fresh sheet if marks overlap the signature.
- Clipboard support depends on your browser and its permissions. Use the PNG download if copying is unavailable.
- This tool produces a raster image. It cannot authenticate a signer.

[Pricing](./pricing.md) · [Privacy and use](./policies.md)
