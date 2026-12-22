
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