const colorPicker = document.getElementById("background-color");
const hexInput = document.getElementById("background-hex");
const imageInput = document.getElementById("background-image");
const removeImageButton = document.getElementById("remove-image");
const chooseImageButton = document.getElementById("choose-image");
const imageFilename = document.getElementById("image-filename");
const hexError = document.getElementById("hex-error");
const textTarget = document.getElementById("text-target");
const coverTextInput = document.getElementById("cover-text-input");
const fontFamily = document.getElementById("font-family");
const fontSize = document.getElementById("font-size");
const fontSizeValue = document.getElementById("font-size-value");
const boldButton = document.getElementById("bold-button");
const italicButton = document.getElementById("italic-button");
const fontColor = document.getElementById("font-color");
const fontHex = document.getElementById("font-hex");
const fontHexError = document.getElementById("font-hex-error");
const alignmentButtons = document.querySelectorAll(".alignment-button");

const textX = document.getElementById("text-x");
const textY = document.getElementById("text-y");
const textWidth = document.getElementById("text-width");

const textXValue = document.getElementById("text-x-value");
const textYValue = document.getElementById("text-y-value");
const textWidthValue = document.getElementById("text-width-value");

const epubInput = document.getElementById("epub-input");
const chooseEpubButton = document.getElementById("choose-epub");
const epubFilename = document.getElementById("epub-filename");
const epubStatus = document.getElementById("epub-status");

const bookTitle = document.getElementById("book-title");
const bookAuthor = document.getElementById("book-author");
const bookPublisher = document.getElementById("book-publisher");

let currentImageUrl = null;
let currentBook = null;

// Background color picker
colorPicker.addEventListener("input", function () {
    const color = colorPicker.value;

    hexInput.value = color;
    setBackgroundColor(color);
    showHexError(hexInput, hexError, false);
});

// Background HEX input
hexInput.addEventListener("input", function () {
    const color = hexInput.value;

    if (isValidHex(color)) {
        colorPicker.value = color;
        setBackgroundColor(color);
        showHexError(hexInput, hexError, false);
    } else {
        showHexError(hexInput, hexError, true);
    }
});

// Hex error
function showHexError(input, error, show) {
    error.hidden = !show;
    input.classList.toggle("invalid", show);
    input.setAttribute("aria-invalid", String(show));
}

function isValidHex(color) {
    return /^#[0-9a-fA-F]{6}$/.test(color);
}

// Background image upload
imageInput.addEventListener("change", function () {
    const file = imageInput.files[0];

    if (!file) {
        return;
    }

    imageFilename.textContent = file.name;

    if (currentImageUrl !== null) {
        URL.revokeObjectURL(currentImageUrl);
    }

    currentImageUrl = URL.createObjectURL(file);

    setBackgroundImage(currentImageUrl);
});

chooseImageButton.addEventListener("click", function () {
    imageInput.click();
});

// Remove background image
removeImageButton.addEventListener("click", function () {
    removeBackgroundImage();

    if (currentImageUrl !== null) {
        URL.revokeObjectURL(currentImageUrl);
        currentImageUrl = null;
    }

    imageFilename.textContent = "No file chosen";
    imageInput.value = "";
});

// Switch between text elements
textTarget.addEventListener("change", syncTextControls);

// Font family
fontFamily.addEventListener("change", function () {
    setCoverTextStyle(
        textTarget.value,
        "fontFamily",
        fontFamily.value
    );
});

// Font size
fontSize.addEventListener("input", function () {
    const size = fontSize.value;

    setCoverTextStyle(
        textTarget.value,
        "fontSize",
        `${size}px`
    );

    fontSizeValue.textContent = size;
});

// Bold
boldButton.addEventListener("click", function () {
    const active = boldButton.classList.contains("active");

    setCoverTextStyle(
        textTarget.value,
        "fontWeight",
        active ? "normal" : "bold"
    );

    updateFormatButton(boldButton, !active);
});

// Italic
italicButton.addEventListener("click", function () {
    const active = italicButton.classList.contains("active");

    setCoverTextStyle(
        textTarget.value,
        "fontStyle",
        active ? "normal" : "italic"
    );

    updateFormatButton(italicButton, !active);
});

// Edit the selected text element
coverTextInput.addEventListener("input", function () {
    const target = textTarget.value;

    setCoverText(target, coverTextInput.value);
});

function updateFormatButton(button, active) {
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
}

function syncTextControls() {
    const target = textTarget.value;

    coverTextInput.value = getCoverText(target);

    // Synchronize font family
    const currentFont = getCoverTextStyle(target, "fontFamily");

    const normalizeFont = function (font) {
        return font.replace(/["'\s]/g, "").toLowerCase();
    };

    for (const option of fontFamily.options) {
        if (normalizeFont(option.value) === normalizeFont(currentFont)) {
            fontFamily.value = option.value;
            break;
        }
    }

    // Synchronize font size
    const size = parseFloat(
        getCoverTextStyle(target, "fontSize")
    );

    fontSize.value = size;
    fontSizeValue.textContent = size;

    // Synchronize bold and italic
    const weight = getCoverTextStyle(target, "fontWeight");
    const style = getCoverTextStyle(target, "fontStyle");

    updateFormatButton(
        boldButton,
        weight === "bold" || Number(weight) >= 700
    );

    updateFormatButton(
        italicButton,
        style === "italic"
    );

    // Synchronize font color
    const currentColor = rgbToHex(
        getCoverTextStyle(target, "color")
    );

    fontColor.value = currentColor;
    fontHex.value = currentColor;

    showHexError(fontHex, fontHexError, false);

    // Synchronize alignment
    const alignment = getCoverTextStyle(target, "textAlign");

    alignmentButtons.forEach(function (button) {
        updateFormatButton(
            button,
            button.dataset.align === alignment
        );
    });

    // Synchronize positioning
    const width = getCoverPercentage(target, "width", "width");
    const x = getCoverPercentage(target, "left", "width");
    const y = getCoverPercentage(target, "top", "height");

    textWidth.value = width;
    textWidthValue.textContent = width;

    textX.value = x;
    textXValue.textContent = x;

    textY.value = y;
    textYValue.textContent = y;
}

// Font color picker
fontColor.addEventListener("input", function () {
    const color = fontColor.value;

    fontHex.value = color;

    setCoverTextStyle(textTarget.value, "color", color);

    showHexError(fontHex, fontHexError, false);
});

// Font HEX input
fontHex.addEventListener("input", function () {
    const color = fontHex.value;

    if (isValidHex(color)) {
        fontColor.value = color;

        setCoverTextStyle(textTarget.value, "color", color);

        showHexError(fontHex, fontHexError, false);
    } else {
        showHexError(fontHex, fontHexError, true);
    }
});

function rgbToHex(rgb) {
    const values = rgb.match(/\d+/g);

    if (!values || values.length < 3) {
        return "#ffffff";
    }

    const hex = values.slice(0, 3).map(function (value) {
        return Number(value).toString(16).padStart(2, "0");
    });

    return "#" + hex.join("");
}

// Text alignment
alignmentButtons.forEach(function (button) {
    button.addEventListener("click", function () {
        const alignment = button.dataset.align;

        setCoverTextStyle(
            textTarget.value,
            "textAlign",
            alignment
        );

        alignmentButtons.forEach(function (item) {
            updateFormatButton(item, item === button);
        });
    });
});

// Horizontal position
textX.addEventListener("input", function () {
    setCoverTextStyle(
        textTarget.value,
        "left",
        `${textX.value}%`
    );

    textXValue.textContent = textX.value;
});

// Vertical position
textY.addEventListener("input", function () {
    setCoverTextStyle(
        textTarget.value,
        "top",
        `${textY.value}%`
    );

    textYValue.textContent = textY.value;
});

// Text box width
textWidth.addEventListener("input", function () {
    const width = textWidth.value;

    setCoverTextStyle(
        textTarget.value,
        "width",
        `${width}%`
    );

    textWidthValue.textContent = width;
});

function getCoverPercentage(target, property, dimension) {
    const preview = document.getElementById("cover-preview");

    const pixels = parseFloat(
        getCoverTextStyle(target, property)
    );

    const total = dimension === "width"
        ? preview.clientWidth
        : preview.clientHeight;

    return total > 0
        ? Math.round(pixels / total * 100)
        : 0;
}

// Open EPUB file picker
chooseEpubButton.addEventListener("click", function () {
    epubInput.click();
});

// Import selected EPUB
epubInput.addEventListener("change", async function () {
    const file = epubInput.files[0];

    if (!file) {
        return;
    }

    currentBook = null;
    exportButton.disabled = true;
    exportStatus.textContent = "";

    setMetadataEnabled(false);

    bookTitle.value = "";
    bookAuthor.value = "";
    bookPublisher.value = "";

    epubFilename.textContent = file.name;
    epubStatus.textContent = "Reading your book...";
    epubStatus.className = "";

    chooseEpubButton.disabled = true;

    try {
        currentBook = await importEpub(file);

        syncBookMetadata();
        setMetadataEnabled(true);
        exportButton.disabled = false;

        epubStatus.textContent = "EPUB imported successfully!";
        epubStatus.className = "success";

        console.log("Imported book:", currentBook);
        console.log("Metadata:", currentBook.metadata);
        console.log("Package path:", currentBook.opfPath);

    } catch (error) {
        currentBook = null;
        setMetadataEnabled(false);

        epubStatus.textContent = error.message;
        epubStatus.className = "error";

        console.error(error);
        exportButton.disabled = true;

    } finally {
        chooseEpubButton.disabled = false;
        epubInput.value = "";
    }
});

// Synchronize book metadata
function syncBookMetadata() {
    bookTitle.value = currentBook.metadata.title;
    bookAuthor.value = currentBook.metadata.author;
    bookPublisher.value = currentBook.metadata.publisher;
}

// Edit book title
bookTitle.addEventListener("input", function () {
    if (currentBook === null) {
        return;
    }

    currentBook.metadata.title = bookTitle.value;
});

// Edit book author
bookAuthor.addEventListener("input", function () {
    if (currentBook === null) {
        return;
    }

    currentBook.metadata.author = bookAuthor.value;
});

// Edit book publisher
bookPublisher.addEventListener("input", function () {
    if (currentBook === null) {
        return;
    }

    currentBook.metadata.publisher = bookPublisher.value;
});

// Enable or disable metadata fields
function setMetadataEnabled(enabled) {
    bookTitle.disabled = !enabled;
    bookAuthor.disabled = !enabled;
    bookPublisher.disabled = !enabled;
}

// Initialize editor controls
syncTextControls();
setMetadataEnabled(false);

// ==============================
// Interior page editor
// ==============================

const includeTitlePage = document.getElementById(
    "include-title-page"
);

const includeExtraPage = document.getElementById(
    "include-extra-page"
);

const pageTarget = document.getElementById("page-target");
const pageContent = document.getElementById("page-content");
const pageFont = document.getElementById("page-font");
const pageSize = document.getElementById("page-size");
const pageAlignment = document.getElementById("page-alignment");
const pageBold = document.getElementById("page-bold");
const pageItalic = document.getElementById("page-italic");


// Enable or disable title page
includeTitlePage.addEventListener("change", function () {
    setInteriorPageProperty(
        "title",
        "enabled",
        includeTitlePage.checked
    );
});


// Enable or disable additional page
includeExtraPage.addEventListener("change", function () {
    setInteriorPageProperty(
        "extra",
        "enabled",
        includeExtraPage.checked
    );
});


// Switch between pages
pageTarget.addEventListener("change", syncPageControls);


// Update selected page
function updateSelectedPage(property, value) {
    const target = pageTarget.value;

    setInteriorPageProperty(target, property, value);
    renderInteriorPage(target);
}


// Edit page content
pageContent.addEventListener("input", function () {
    updateSelectedPage("content", pageContent.value);
});


// Font family
pageFont.addEventListener("change", function () {
    updateSelectedPage("fontFamily", pageFont.value);
});


// Font size
pageSize.addEventListener("change", function () {
    updateSelectedPage("fontSize", pageSize.value);
});


// Alignment
pageAlignment.addEventListener("change", function () {
    updateSelectedPage("alignment", pageAlignment.value);
});


// Bold
pageBold.addEventListener("click", function () {
    const page = getInteriorPage(pageTarget.value);

    updateSelectedPage("bold", !page.bold);

    updateFormatButton(pageBold, page.bold);
});


// Italic
pageItalic.addEventListener("click", function () {
    const page = getInteriorPage(pageTarget.value);

    updateSelectedPage("italic", !page.italic);

    updateFormatButton(pageItalic, page.italic);
});


// Synchronize page controls
function syncPageControls() {
    const target = pageTarget.value;
    const page = getInteriorPage(target);

    pageContent.value = page.content;
    pageFont.value = page.fontFamily;
    pageSize.value = page.fontSize;
    pageAlignment.value = page.alignment;

    updateFormatButton(pageBold, page.bold);
    updateFormatButton(pageItalic, page.italic);

    renderInteriorPage(target);
}


// Initialize interior editor
includeTitlePage.checked = interiorPages.title.enabled;
includeExtraPage.checked = interiorPages.extra.enabled;

syncPageControls();

// Editor tab switching

const coverTab = document.getElementById("cover-tab");
const interiorTab = document.getElementById("interior-tab");

const coverEditor = document.getElementById("cover-editor");
const interiorEditor = document.getElementById("interior-section");

function switchEditor(target) {
    const showCover = target === "cover";

    coverEditor.hidden = !showCover;
    interiorEditor.hidden = showCover;

    updateFormatButton(coverTab, showCover);
    updateFormatButton(interiorTab, !showCover);
}

coverTab.addEventListener("click", function () {
    switchEditor("cover");
});

interiorTab.addEventListener("click", function () {
    switchEditor("interior");
});

switchEditor("cover");

// ==============================
// EPUB download
// ==============================

const exportButton = document.getElementById("export-button");
const exportStatus = document.getElementById("export-status");

let isExporting = false;


// Download a generated EPUB
function downloadEpub(blob, title) {
    const filename = title
        .replace(/[<>:"/\\|?*\u0000-\u001F]/g, "_")
        .trim() || "My_Book";

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = `${filename}.epub`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 10000);
}


// Handle the export button
exportButton.addEventListener("click", async function () {
    if (!currentBook || isExporting) {
        return;
    }

    const previousEditor = coverEditor.hidden
        ? "interior"
        : "cover";

    const book = currentBook;

    isExporting = true;

    exportButton.disabled = true;
    exportButton.textContent = "Generating EPUB...";

    exportStatus.textContent = "Preparing your book...";

    chooseEpubButton.disabled = true;

    try {
        // The cover must be visible for html2canvas
        switchEditor("cover");

        exportStatus.textContent = "Generating cover image...";

        const coverBlob = await generateCoverImage();

        exportStatus.textContent = "Packaging your EPUB...";

        const epubBlob = await exportEpub(
            book,
            coverBlob
        );

        downloadEpub(
            epubBlob,
            book.metadata.title
        );

        exportStatus.textContent =
            "Your EPUB is ready! Check your downloads.";

    } catch (error) {
        console.error(error);

        exportStatus.textContent =
            `Export failed: ${error.message}`;

    } finally {
        switchEditor(previousEditor);

        isExporting = false;

        exportButton.disabled = !currentBook;
        exportButton.textContent = "Download EPUB";

        chooseEpubButton.disabled = false;
    }
});