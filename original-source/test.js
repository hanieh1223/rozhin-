let colorPicker;
const defaultColor = "#0000ff";
var body1 = document.getElementsByTagName("body")[0];

window.addEventListener("load", startup, false);

function startup() {
    colorPicker = document.querySelector("#color-picker");
    colorPicker.value = defaultColor;
    colorPicker.addEventListener("input", updateFirst, false);
    colorPicker.select();
}

function updateFirst(event) {
    if (body1) {
        body1.style.background= event.target.value;
    }
}