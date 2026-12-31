// Types sample questions in the robot's speech bubble
const samples = [
    "Tell me about yourself.",
    "What is the difference between a list and a tuple?",
    "Describe a problem you solved recently.",
    "Why should we hire you?"
];
const output = document.getElementById("typed");

if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    let question = 0;
    let letter = 0;
    function type() {
        const text = samples[question];
        output.textContent = text.slice(0, ++letter);
        if (letter < text.length) {
            setTimeout(type, 55);
        } else {
            question = (question + 1) % samples.length;
            letter = 0;
            setTimeout(type, 2200);
        }
    }
    type();
}
