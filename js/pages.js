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