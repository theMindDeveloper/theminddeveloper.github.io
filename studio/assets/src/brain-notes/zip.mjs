// A zip file, without a package. files: [[name, Buffer or text]]
import zlib from "node:zlib"
export function zip(files, day = new Date()) {
  const date = ((day.getFullYear() - 1980) << 9) | ((day.getMonth() + 1) << 5) | day.getDate(), parts = [], list = []; let at = 0
  for (const [name, content] of files) {
    const n = Buffer.from(name, "utf8"), raw = Buffer.isBuffer(content) ? content : Buffer.from(content, "utf8"), small = zlib.deflateRawSync(raw, { level: 9 }), packed = small.length < raw.length, data = packed ? small : raw, h = Buffer.alloc(26); h.writeUInt16LE(20, 0); h.writeUInt16LE(0x800, 2) /* names in UTF-8 */; h.writeUInt16LE(packed ? 8 : 0, 4); h.writeUInt16LE(0, 6); h.writeUInt16LE(date, 8); h.writeUInt32LE(zlib.crc32(raw), 10); h.writeUInt32LE(data.length, 14); h.writeUInt32LE(raw.length, 18); h.writeUInt16LE(n.length, 22)
    parts.push(Buffer.from("PK\x03\x04", "latin1"), h, n, data); const c = Buffer.alloc(46); c.write("PK\x01\x02", 0, "latin1"); c.writeUInt16LE(20, 4); h.copy(c, 6); c.writeUInt32LE(at, 42); list.push(c, n); at += 30 + n.length + data.length
  }
  // the table at the end: 46 bytes for each file, then its name
  const table = Buffer.concat(list), end = Buffer.alloc(22); end.write("PK\x05\x06", 0, "latin1"); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(table.length, 12); end.writeUInt32LE(at, 16); return Buffer.concat([...parts, table, end])
}
