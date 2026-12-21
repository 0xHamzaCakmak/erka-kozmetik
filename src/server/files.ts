import { PDFDocument } from "pdf-lib";
import { fromBuffer } from "yauzl";
import { fail } from "./http";
function spreadsheet(buf: Buffer) {
  return new Promise<boolean>((resolve) =>
    fromBuffer(buf, { lazyEntries: true }, (err, zip) => {
      if (err || !zip) return resolve(false);
      let bytes = 0,
        workbook = false,
        types = false,
        sheet = false;
      zip.on("error", () => resolve(false));
      zip.on("entry", (entry) => {
        const path = entry.fileName;
        bytes += entry.uncompressedSize;
        if (
          entry.isEncrypted() ||
          bytes > 50000000 ||
          zip.entryCount > 2500 ||
          /vbaProject|\.exe$/i.test(path)
        ) {
          zip.close();
          return resolve(false);
        }
        if (path === "xl/workbook.xml") workbook = true;
        if (path === "[Content_Types].xml") types = true;
        if (/^xl\/worksheets\/sheet\d+\.xml$/.test(path)) sheet = true;
        zip.readEntry();
      });
      zip.on("end", () => resolve(workbook && types && sheet));
      zip.readEntry();
    }),
  );
}
export async function inspect(file: File) {
  if (file.size > 10485760 || !file.size) fail(413, "size");
  const data = Buffer.from(await file.arrayBuffer());
  const filename = file.name.replace(/[^\p{L}\d._ -]/gu, "_").slice(-180);
  try {
    if (
      /\.pdf$/i.test(filename) &&
      data.subarray(0, 5).toString() === "%PDF-" &&
      data.subarray(-1024).includes("%%EOF")
    ) {
      const doc = await PDFDocument.load(data, { updateMetadata: false });
      if (!doc.isEncrypted && doc.getPageCount() > 0) return { data, filename };
    }
    if (
      /\.xlsx$/i.test(filename) &&
      data.readUInt32LE(0) === 0x04034b50 &&
      (await spreadsheet(data))
    )
      return { data, filename };
  } catch {}
  return fail(422, "file");
}
