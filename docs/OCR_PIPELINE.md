# OCR and Document Processing — DJV Run Club

## 1. Goal
Extract registration data and Strava activity information without a dedicated OCR server or mandatory paid AI service.

Registration processing runs in the administrator's browser. Members process and submit their own Strava screenshots in the member page; extracted records are persisted to Supabase after validation.

## 2. Libraries
- PDF.js: inspect, extract text and render PDF pages.
- pdf-lib: inspect and read fillable PDF form fields where supported.
- Tesseract.js: browser OCR using WebAssembly and preferably a Web Worker.
- A maintained image-processing approach for resize, orientation and contrast adjustments only when needed.

Check current library versions, browser compatibility and licensing before adding dependencies.

## 3. Registration PDF pipeline (optional legacy tool)
1. Validate file type and size.
2. Load the PDF safely.
3. Inspect page count and available form fields.
4. Extract native text.
5. Extract fillable field values where present.
6. Determine whether extracted text is sufficient.
7. Render pages requiring OCR.
8. Run OCR in a worker.
9. Parse candidate values into the registration schema.
10. Validate required fields and formats.
11. Show editable review to the administrator.
12. On approval, save member, consent metadata and private original PDF.

Never auto-approve a member based solely on OCR.

## 4. Strava screenshot pipeline
1. Validate file type, dimensions and size.
2. Preprocess only if needed.
3. Run Tesseract.js OCR in a worker.
4. Parse text into candidate fields.
5. Normalise date, time, distance and duration.
6. Validate the activity type is an allowed running type.
7. Match athlete name to a member or ask for selection.
8. Detect duplicates.
9. Match activity timestamp to eligible event window.
10. Persist reliable activities automatically.
11. Send uncertain records to an exception list.
12. Store screenshot privately and refresh derived analytics.

## 5. Parsing strategy
Tesseract returns text, not a semantic activity object. Implement a dedicated parser with:
- Known labels and label variants.
- Unit normalisation (`km`, `mi`, metres).
- Duration parsing.
- Locale-aware date parsing with explicit supported formats.
- Pace parsing and calculation.
- Activity-type allowlist.
- Confidence/uncertainty rules.

Do not parse values solely by fixed line positions. Strava layouts can change and screenshots can be cropped. Use label proximity and validation rules.

## 6. Confidence and exceptions
Do not assume OCR confidence is a calibrated probability. Define practical validation rules.

Examples of exceptions:
- Missing activity date.
- Unsupported activity type.
- Unparseable distance or moving time.
- Unmatched or ambiguous member.
- Multiple possible event matches.
- Likely duplicate.
- Conflicting extracted values.

A reliable activity should be saved without routine administrator approval. An uncertain activity should not be silently assigned.

## 7. Worker and UI behaviour
- Load OCR worker lazily.
- Show progress and clear errors.
- Support retry and cancellation.
- Avoid freezing the main UI thread.
- Clean up workers and object URLs.
- Avoid processing extremely large images without size checks.
- Provide a fallback if WebAssembly or worker initialisation fails.

## 8. Privacy
- Do not send registration PDFs or screenshots to third-party OCR providers.
- Do not log raw medical or emergency-contact data.
- Store original files in private Supabase buckets.
- Define retention and deletion behaviour.
