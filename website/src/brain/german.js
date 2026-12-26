import { speak } from "./words.js"
const german = document.getElementById("german")
if (german) speak(JSON.parse(german.textContent))
