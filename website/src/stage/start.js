import "../scripts/arrange.js"
import { openHead } from "./open.js"
import { stage } from "./stage.js"
import { header } from "./header.js"
import { language } from "./language.js"
import { keepPictures } from "./pictures.js"
keepPictures()
header()
const head = openHead()
window.stage = await stage()
language(head)
document.documentElement.dataset.stands = "" // from here on the page works
await window.stage.all // every screen is there; the live view and the tests wait for it
document.documentElement.dataset.ready = ""
