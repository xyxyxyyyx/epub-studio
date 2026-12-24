
function setBackgroundColor(color) {
    const preview = document.getElementById("cover-preview");

    preview.style.backgroundColor = color;
}

function setBackgroundImage(imageUrl) {
    const preview = document.getElementById("cover-preview");

    preview.style.backgroundImage = `url("${imageUrl}")`;
}

function removeBackgroundImage() {
    const preview = document.getElementById("cover-preview");

    preview.style.backgroundImage = "none";
}


function getCoverTextElement(target) {
    return document.getElementById(`cover-${target}`);
}

function setCoverText(target, text) {
    const element = getCoverTextElement(target);

    element.textContent = text;
}

function getCoverText(target) {
    const element = getCoverTextElement(target);

    return element.textContent;
}

function setCoverTextStyle(target, property, value) {
    const element = getCoverTextElement(target);

    element.style[property] = value;
}

function getCoverTextStyle(target, property) {
    const element = getCoverTextElement(target);

    return window.getComputedStyle(element)[property];
}

// Generate the cover as a PNG image
async function generateCoverImage() {
    const preview = document.getElementById("cover-preview");

    if (preview.offsetWidth === 0) {
        throw new Error("The cover preview must be visible.");
    }

    await document.fonts.ready;

    const canvas = await html2canvas(preview, {
        scale: 1600 / preview.offsetWidth,
        backgroundColor: null,
        logging: false
    });

    return new Promise(function (resolve, reject) {
        canvas.toBlob(function (blob) {
            if (blob) {
                resolve(blob);
            } else {
                reject(new Error("Failed to generate cover image."));
            }
        }, "image/png");
    });
}