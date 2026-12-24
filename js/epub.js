
const CONTAINER_NS =
    "urn:oasis:names:tc:opendocument:xmlns:container";

const OPF_NS =
    "http://www.idpf.org/2007/opf";

const DC_NS =
    "http://purl.org/dc/elements/1.1/";


function parseXML(text) {
    const parser = new DOMParser();

    const document = parser.parseFromString(
        text,
        "application/xml"
    );

    if (document.getElementsByTagName("parsererror").length > 0) {
        throw new Error("The EPUB contains invalid XML.");
    }

    return document;
}


async function readZipText(zip, path) {
    const file = zip.file(path);

    if (!file) {
        throw new Error(`Missing EPUB file: ${path}`);
    }

    return await file.async("string");
}


function getMetadataValue(document, name) {
    const elements = document.getElementsByTagNameNS(
        DC_NS,
        name
    );

    return elements.length > 0
        ? elements[0].textContent.trim()
        : "";
}


async function importEpub(file) {
    // Open the EPUB archive
    const zip = await JSZip.loadAsync(file);

    // Verify the EPUB file type
    const mimetype = await readZipText(zip, "mimetype");

    if (mimetype.trim() !== "application/epub+zip") {
        throw new Error("This file is not a valid EPUB.");
    }

    // Reject EPUBs with encrypted resources for now
    if (zip.file("META-INF/encryption.xml")) {
        throw new Error(
            "EPUBs with encrypted resources are not supported yet."
        );
    }

    // Locate the package file
    const containerText = await readZipText(
        zip,
        "META-INF/container.xml"
    );

    const containerDocument = parseXML(containerText);

    const rootfiles = containerDocument.getElementsByTagNameNS(
        CONTAINER_NS,
        "rootfile"
    );

    if (rootfiles.length === 0) {
        throw new Error("Cannot locate the EPUB package file.");
    }

    const opfPath = rootfiles[0].getAttribute("full-path");

    if (!opfPath) {
        throw new Error("The EPUB package path is missing.");
    }

    // Read the package document
    const opfText = await readZipText(zip, opfPath);
    const opfDocument = parseXML(opfText);

    const packageElement = opfDocument.documentElement;

    if (
        packageElement.localName !== "package" ||
        packageElement.namespaceURI !== OPF_NS
    ) {
        throw new Error("Invalid EPUB package document.");
    }

    const version = packageElement.getAttribute("version");

    if (!version || !version.startsWith("3.")) {
        throw new Error("Only EPUB 3 files are supported.");
    }

    // Extract book metadata
    const metadata = {
        title: getMetadataValue(opfDocument, "title"),
        author: getMetadataValue(opfDocument, "creator"),
        publisher: getMetadataValue(opfDocument, "publisher")
    };

    // Return the imported book
    return {
        zip: zip,
        opfPath: opfPath,
        opfDocument: opfDocument,
        metadata: metadata,
        version: version
    };
}

// ==============================
// EPUB metadata editing
// ==============================

function setMetadataValue(document, name, value) {
    const metadata = document.getElementsByTagNameNS(
        OPF_NS,
        "metadata"
    )[0];

    if (!metadata) {
        throw new Error("EPUB metadata section is missing.");
    }

    let element = metadata.getElementsByTagNameNS(
        DC_NS,
        name
    )[0];

    // Create the metadata element if it does not exist
    if (!element) {
        if (!value.trim()) {
            return;
        }

        element = document.createElementNS(
            DC_NS,
            `dc:${name}`
        );

        metadata.appendChild(element);
    }

    // Update its value
    element.textContent = value.trim();
}


function updateEpubMetadata(document, metadata) {
    if (!metadata.title.trim()) {
        throw new Error("Book title cannot be empty.");
    }

    setMetadataValue(
        document,
        "title",
        metadata.title
    );

    setMetadataValue(
        document,
        "creator",
        metadata.author
    );

    setMetadataValue(
        document,
        "publisher",
        metadata.publisher
    );
}

// ==============================
// EPUB cover embedding
// ==============================

// Get the directory containing the OPF file
function getOpfDirectory(opfPath) {
    const index = opfPath.lastIndexOf("/");

    return index === -1
        ? ""
        : opfPath.substring(0, index + 1);
}


// Generate a unique XML ID
function getUniqueId(document, baseId) {
    let id = baseId;
    let counter = 1;

    const existingIds = Array.from(
        document.getElementsByTagName("*")
    ).map(element => element.getAttribute("id"));

    while (existingIds.includes(id)) {
        id = `${baseId}-${counter}`;
        counter++;
    }

    return id;
}


// Generate a unique filename
function getUniqueFilename(zip, directory, name, extension) {
    let filename = `${name}.${extension}`;
    let counter = 1;

    while (zip.file(directory + filename)) {
        filename = `${name}-${counter}.${extension}`;
        counter++;
    }

    return filename;
}


// Embed the generated cover image
async function embedCoverImage(zip, document, opfPath, blob) {
    const manifest = document.getElementsByTagNameNS(
        OPF_NS,
        "manifest"
    )[0];

    if (!manifest) {
        throw new Error("EPUB manifest is missing.");
    }

    // Remove the cover-image designation from old images
    const items = manifest.getElementsByTagNameNS(
        OPF_NS,
        "item"
    );

    for (const item of items) {
        const properties = (
            item.getAttribute("properties") || ""
        ).split(/\s+/).filter(Boolean);

        const updated = properties.filter(
            property => property !== "cover-image"
        );

        if (updated.length > 0) {
            item.setAttribute(
                "properties",
                updated.join(" ")
            );
        } else {
            item.removeAttribute("properties");
        }
    }

    // Generate a unique path and ID
    const directory = getOpfDirectory(opfPath);

    const filename = getUniqueFilename(
        zip,
        directory,
        "epub-studio-cover",
        "png"
    );

    const id = getUniqueId(
        document,
        "epub-studio-cover"
    );

    // Add the PNG to the archive
    zip.file(
        directory + filename,
        await blob.arrayBuffer()
    );

    // Register the image in the manifest
    const coverItem = document.createElementNS(
        OPF_NS,
        "item"
    );

    coverItem.setAttribute("id", id);
    coverItem.setAttribute("href", filename);
    coverItem.setAttribute("media-type", "image/png");
    coverItem.setAttribute("properties", "cover-image");

    manifest.appendChild(coverItem);

    // Update legacy cover metadata if present
    const metadata = document.getElementsByTagNameNS(
        OPF_NS,
        "metadata"
    )[0];

    const metaElements = metadata.getElementsByTagNameNS(
        OPF_NS,
        "meta"
    );

    for (const meta of metaElements) {
        if (meta.getAttribute("name") === "cover") {
            meta.setAttribute("content", id);
        }
    }

    return {
        id: id,
        filename: filename,
        path: directory + filename
    };
}

// ==============================
// EPUB page registration
// ==============================

function getManifest(document) {
    const manifest = document.getElementsByTagNameNS(
        OPF_NS,
        "manifest"
    )[0];

    if (!manifest) {
        throw new Error("EPUB manifest is missing.");
    }

    return manifest;
}


function getSpine(document) {
    const spine = document.getElementsByTagNameNS(
        OPF_NS,
        "spine"
    )[0];

    if (!spine) {
        throw new Error("EPUB spine is missing.");
    }

    return spine;
}


// Add an XHTML document to the archive and manifest
function addXhtmlPage(zip, document, opfPath, name, content) {
    const directory = getOpfDirectory(opfPath);

    const filename = getUniqueFilename(
        zip,
        directory,
        name,
        "xhtml"
    );

    const id = getUniqueId(document, name);

    // Validate the generated XHTML
    parseXML(content);

    // Store the XHTML file
    zip.file(directory + filename, content);

    // Register the page in the manifest
    const item = document.createElementNS(
        OPF_NS,
        "item"
    );

    item.setAttribute("id", id);
    item.setAttribute("href", filename);
    item.setAttribute(
        "media-type",
        "application/xhtml+xml"
    );

    getManifest(document).appendChild(item);

    return id;
}


// Insert pages at the beginning of the reading order
function prependSpinePages(document, pageIds) {
    const spine = getSpine(document);

    const firstPage = spine.getElementsByTagNameNS(
        OPF_NS,
        "itemref"
    )[0] || null;

    for (const id of pageIds) {
        const itemref = document.createElementNS(
            OPF_NS,
            "itemref"
        );

        itemref.setAttribute("idref", id);

        spine.insertBefore(itemref, firstPage);
    }
}

// ==============================
// Existing front-page handling
// ==============================

function removeExistingFrontPage(document, type) {
    const manifest = getManifest(document);
    const spine = getSpine(document);

    const items = Array.from(
        manifest.getElementsByTagNameNS(
            OPF_NS,
            "item"
        )
    );

    const knownNames = type === "cover"
        ? [
            "cover.xhtml",
            "cover.html",
            "cover_page.xhtml"
        ]
        : [
            "title_page.xhtml",
            "titlepage.xhtml",
            "title-page.xhtml"
        ];

    const studioPrefix = type === "cover"
        ? "epub-studio-cover-page"
        : "epub-studio-title-page";

    const matchingIds = items.filter(item => {
        const href = item.getAttribute("href") || "";
        const filename = href.split("/").pop();

        const id = item.getAttribute("id") || "";

        return (
            item.getAttribute("media-type") ===
                "application/xhtml+xml" &&
            (
                knownNames.includes(filename) ||
                id === studioPrefix ||
                id.startsWith(studioPrefix + "-")
            )
        );
    }).map(item => item.getAttribute("id"));

    const references = Array.from(
        spine.getElementsByTagNameNS(
            OPF_NS,
            "itemref"
        )
    );

    for (const reference of references) {
        if (matchingIds.includes(
            reference.getAttribute("idref")
        )) {
            reference.remove();
        }
    }
}

// ==============================
// EPUB export
// ==============================

async function exportEpub(book, coverBlob) {
    // Create an independent package document
    const document = book.opfDocument.cloneNode(true);

    // Create a fresh archive
    const zip = new JSZip();

    // EPUB requires mimetype to be first and uncompressed
    zip.file("mimetype", "application/epub+zip", {
        compression: "STORE"
    });

    // Copy all original resources
    for (const path of Object.keys(book.zip.files)) {
        const file = book.zip.files[path];

        if (path === "mimetype" || file.dir) {
            continue;
        }

        zip.file(
            path,
            await file.async("uint8array"),
            { createFolders: false }
        );
    }

    // Update metadata
    updateEpubMetadata(document, book.metadata);

    // Remove identifiable old cover pages
    removeExistingFrontPage(document, "cover");

    // Embed the new cover image
    const cover = await embedCoverImage(
        zip,
        document,
        book.opfPath,
        coverBlob
    );

    // Create the new cover page
    const coverPageId = addXhtmlPage(
        zip,
        document,
        book.opfPath,
        "epub-studio-cover-page",
        generateCoverXhtml(
            cover.filename,
            book.metadata.title
        )
    );

    const pageIds = [coverPageId];

    // Optional customized title page
    if (getInteriorPage("title").enabled) {
        removeExistingFrontPage(document, "title");

        const titlePageId = addXhtmlPage(
            zip,
            document,
            book.opfPath,
            "epub-studio-title-page",
            generateInteriorXhtml("title")
        );

        pageIds.push(titlePageId);
    }

    // Optional additional page
    if (getInteriorPage("extra").enabled) {
        const extraPageId = addXhtmlPage(
            zip,
            document,
            book.opfPath,
            "epub-studio-extra-page",
            generateInteriorXhtml("extra")
        );

        pageIds.push(extraPageId);
    }

    // Update reading order
    prependSpinePages(document, pageIds);

    // Update the modification timestamp
    const metadata = document.getElementsByTagNameNS(
        OPF_NS,
        "metadata"
    )[0];

    let modified = metadata.querySelector(
        '[property="dcterms:modified"]'
    );

    if (!modified) {
        modified = document.createElementNS(
            OPF_NS,
            "meta"
        );

        modified.setAttribute(
            "property",
            "dcterms:modified"
        );

        metadata.appendChild(modified);
    }

    modified.textContent = new Date()
        .toISOString()
        .replace(/\.\d{3}Z$/, "Z");

    // Serialize the modified package document
    const opfContent = new XMLSerializer()
        .serializeToString(document);

    // Validate the XML before saving
    parseXML(opfContent);

    // Replace the package document
    zip.file(book.opfPath, opfContent);

    // Generate the final EPUB
    return await zip.generateAsync({
        type: "blob",
        mimeType: "application/epub+zip",
        compression: "DEFLATE"
    });
}