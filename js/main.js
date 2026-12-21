
const colorPicker = document.getElementById("background-color");
const hexInput = document.getElementById("background-hex");
const imageInput = document.getElementById("background-image");
const removeImageButton = document.getElementById("remove-image");
const chooseImageButton = document.getElementById("choose-image");
const imageFilename = document.getElementById("image-filename");
const hexError = document.getElementById("hex-error");
const textTarget = document.getElementById("text-target");
const coverTextInput = document.getElementById("cover-text-input");

let currentImageUrl = null;

// Color picker
colorPicker.addEventListener("input", function () {
    const color = colorPicker.value;

    hexInput.value = color;
    setBackgroundColor(color);
    showHexError(false);
});

// Manual HEX input
hexInput.addEventListener("input", function () {
    const color = hexInput.value;

    if (/^#[0-9a-fA-F]{6}$/.test(color)) {
        colorPicker.value = color;
        setBackgroundColor(color);
        showHexError(false);
    } else {
        showHexError(true);
    }
});

// Hex error
function showHexError(show) {
    hexError.hidden = !show;
    hexInput.classList.toggle("invalid", show);
    hexInput.setAttribute("aria-invalid", String(show));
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
textTarget.addEventListener("change", function () {
    const target = textTarget.value;

    coverTextInput.value = getCoverText(target);
});

// Edit the selected text element
coverTextInput.addEventListener("input", function () {
    const target = textTarget.value;

    setCoverText(target, coverTextInput.value);
});

// Synchronize initial text
coverTextInput.value = getCoverText(textTarget.value).trim();
