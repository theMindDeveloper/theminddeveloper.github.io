// Pictures are for looking at: they cannot be dragged away, marked, or saved with the right mouse button or a long press. Links and texts keep their menus.
// Whoever wants a picture can still take a screenshot; nothing on the web can prevent that. So the portrait is only as large as the page needs it.
export function keepPictures() {
  const look = document.createElement("style"); look.textContent = "img, canvas, video { -webkit-user-drag: none; -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; }"; document.head.append(look)
  const picture = (e) => e.target instanceof Element && e.target.matches("img, canvas, video")
  for (const kind of ["contextmenu", "dragstart"]) addEventListener(kind, (e) => { if (picture(e)) e.preventDefault() })
}
