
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
