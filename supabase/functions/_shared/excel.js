import { zipSync, strToU8 } from "fflate";
import { COLUMNS, localDate, escapeHtml } from "./data.js";
export function createExcel(rows) {
  const xml = (value) =>
    escapeHtml(
      String(value ?? "").replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, ""),
    );
  const table = [
    COLUMNS.map(([, label]) => label),
    ...rows.map((row) =>
      COLUMNS.map(([key]) =>
        key === "updated_at" ? localDate(row[key]) : row[key],
      ),
    ),
  ];
  const sheet = table
    .map(
      (row, i) =>
        '<row r="' +
        (i + 1) +
        '">' +
        row
          .map(
            (v, j) =>
              '<c r="' +
              String.fromCharCode(65 + j) +
              (i + 1) +
              '"' +
              (typeof v === "number" && Number.isFinite(v)
                ? "><v>" + v + "</v>"
                : ' t="inlineStr"><is><t xml:space="preserve">' +
                  xml(v) +
                  "</t></is>") +
              "</c>",
          )
          .join("") +
        "</row>",
    )
    .join("");
  const files = {
    "[Content_Types].xml":
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    "_rels/.rels":
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    "xl/workbook.xml":
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Confirmări" sheetId="1" r:id="rId1"/></sheets></workbook>',
    "xl/_rels/workbook.xml.rels":
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    "xl/worksheets/sheet1.xml":
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="17" width="24" customWidth="1"/></cols><sheetData>' +
      sheet +
      '</sheetData><autoFilter ref="A1:Q' +
      table.length +
      '"/></worksheet>',
  };
  return zipSync(
    Object.fromEntries(
      Object.entries(files).map(([name, value]) => [
        name,
        strToU8(
          '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + value,
        ),
      ]),
    ),
  );
}
