const interiorPages = {
    title: {
        enabled: false,
        content: "Your book title\n\nAuthor name",
        fontFamily: "serif",
        fontSize: "1.5",
        alignment: "center",
        bold: false,
        italic: false
    },

    extra: {
        enabled: false,
        content: "",
        fontFamily: "serif",
        fontSize: "1",
        alignment: "center",
        bold: false,
        italic: false
    }
};


function getInteriorPage(target) {
    return interiorPages[target];
}


function setInteriorPageProperty(target, property, value) {
    interiorPages[target][property] = value;
}


function renderInteriorPage(target) {
    const page = getInteriorPage(target);

    const preview = document.getElementById(
        "interior-preview"
    );

    preview.textContent = page.content;

    preview.style.fontFamily = page.fontFamily;
    preview.style.fontSize = `${page.fontSize}rem`;
    preview.style.textAlign = page.alignment;

    preview.style.fontWeight =
        page.bold ? "bold" : "normal";

    preview.style.fontStyle =
        page.italic ? "italic" : "normal";
}

// ==============================
// Interior XHTML generation
// ==============================

const XHTML_NS = "http://www.w3.org/1999/xhtml";


// Escape special XML characters
function escapeXML(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}


// Generate an interior page
function generateInteriorXhtml(target) {
    const page = getInteriorPage(target);

    const title = target === "title"
        ? "Title page"
        : "Additional page";

    const weight = page.bold ? "bold" : "normal";
    const style = page.italic ? "italic" : "normal";

    const content = escapeXML(page.content)
        .replace(/\r\n?/g, "\n")
        .replace(/\n/g, "<br />");

    return `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="${XHTML_NS}">
<head>
    <title>${title}</title>
    <style type="text/css">
        body {
            margin: 10%;
            font-family: ${page.fontFamily};
            font-size: ${page.fontSize}em;
            text-align: ${page.alignment};
            font-weight: ${weight};
            font-style: ${style};
            line-height: 1.5;
            overflow-wrap: break-word;
        }
    </style>
</head>
<body>
    <div>${content}</div>
</body>
</html>`;
}

// Generate an XHTML wrapper for the cover image
function generateCoverXhtml(filename, bookTitle) {
    return `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="${XHTML_NS}"
      xmlns:epub="http://www.idpf.org/2007/ops">
<head>
    <title>Cover</title>
    <style type="text/css">
        body {
            margin: 0;
            padding: 0;
            text-align: center;
        }

        img {
            max-width: 100%;
            max-height: 100vh;
            width: auto;
            height: auto;
        }
    </style>
</head>
<body epub:type="cover">
    <div>
        <img src="${escapeXML(filename)}"
             alt="${escapeXML(bookTitle)}" />
    </div>
</body>
</html>`;
}