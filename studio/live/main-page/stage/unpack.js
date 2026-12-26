// Unpacks the layers of a volume beside the page, so that nothing on the page waits for it. In: [number, bytes of a WebP picture, width, height]. Out: [number, one byte for every point]; without the points: it could not be done here.
let c, x
onmessage = async (e) => {
  const [n, bytes, X, Y] = e.data
  try {
    if (!c) { c = new OffscreenCanvas(X, Y); x = c.getContext("2d", { willReadFrequently: true, alpha: false }); x.fillStyle = "#7b7b7b"; x.fillRect(0, 0, 8, 8); const t = x.getImageData(0, 0, 8, 8).data; for (let i = 0; i < 256; i += 4) if (t[i] !== 123) throw Error("this browser changes what one reads") } // a protection against tracking, in Firefox for example
    const m = await createImageBitmap(new Blob([bytes], { type: "image/webp" }), { colorSpaceConversion: "none", premultiplyAlpha: "none" }); x.drawImage(m, 0, 0); m.close()
    const p = x.getImageData(0, 0, X, Y).data, o = new Uint8Array(X * Y); for (let i = 0, j = 0; j < o.length; i += 4) o[j++] = p[i]
    postMessage([n, o], [o.buffer])
  } catch { postMessage([n]) }
}
