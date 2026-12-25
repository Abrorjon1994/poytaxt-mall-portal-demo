"""Lightweight, dependency-free CSV and XLSX spreadsheet parser for catalog import.

Supports:
- UTF-8 / UTF-8-SIG / Latin-1 `.csv` files (comma or semicolon delimited)
- Standard OOXML `.xlsx` workbooks (via stdlib `zipfile` + `xml.etree.ElementTree`)
"""

from __future__ import annotations

import csv
import io
import re
import xml.etree.ElementTree as ET
import zipfile

MAX_IMPORT_BYTES = 2 * 1024 * 1024  # 2 MB upload cap
MAX_IMPORT_ROWS = 500
MAX_UNCOMPRESSED_XLSX_BYTES = 10 * 1024 * 1024  # Zip-bomb guard


class SpreadsheetImportError(ValueError):
    """Raised when an uploaded CSV or XLSX file cannot be parsed safely."""


def _col_letters_to_index(cell_ref: str) -> int:
    match = re.match(r"^([A-Za-z]+)", cell_ref or "")
    if not match:
        return -1
    idx = 0
    for ch in match.group(1).upper():
        idx = idx * 26 + (ord(ch) - ord("A") + 1)
    return idx - 1


def _parse_csv(raw_bytes: bytes) -> list[dict[str, str]]:
    text = None
    for enc in ("utf-8-sig", "utf-8", "cp1251", "latin-1"):
        try:
            text = raw_bytes.decode(enc)
            break
        except UnicodeDecodeError:
            continue
    if text is None or not text.strip():
        raise SpreadsheetImportError("CSV file is empty or unreadable.")

    sample = text[:2048]
    delimiter = ";" if sample.count(";") > sample.count(",") else ","
    reader = csv.reader(io.StringIO(text), delimiter=delimiter)
    raw_rows = list(reader)
    if len(raw_rows) < 2:
        raise SpreadsheetImportError("CSV must contain a header row and at least one data row.")

    headers = [h.strip().lower() for h in raw_rows[0]]
    rows: list[dict[str, str]] = []
    for raw in raw_rows[1 : MAX_IMPORT_ROWS + 1]:
        if not any(cell.strip() for cell in raw):
            continue
        row = {
            headers[i]: (raw[i].strip() if i < len(raw) else "")
            for i in range(len(headers))
            if headers[i]
        }
        rows.append(row)
    return rows


def _parse_xlsx(raw_bytes: bytes) -> list[dict[str, str]]:
    try:
        zf = zipfile.ZipFile(io.BytesIO(raw_bytes))
    except zipfile.BadZipFile as exc:
        raise SpreadsheetImportError("Invalid .xlsx file.") from exc

    with zf:
        total_uncompressed = sum(info.file_size for info in zf.infolist())
        if total_uncompressed > MAX_UNCOMPRESSED_XLSX_BYTES:
            raise SpreadsheetImportError("XLSX file exceeds safety size limit.")

        names = set(zf.namelist())
        sheet_candidates = sorted(
            n for n in names if re.match(r"^xl/worksheets/sheet\d+\.xml$", n)
        )
        if not sheet_candidates:
            raise SpreadsheetImportError("No worksheet found inside .xlsx file.")

        shared_strings: list[str] = []
        if "xl/sharedStrings.xml" in names:
            ss_root = ET.fromstring(zf.read("xl/sharedStrings.xml"))
            for si in ss_root.iter():
                if si.tag.endswith("}si") or si.tag == "si":
                    parts = [
                        (t.text or "")
                        for t in si.iter()
                        if t.tag.endswith("}t") or t.tag == "t"
                    ]
                    shared_strings.append("".join(parts))

        ws_root = ET.fromstring(zf.read(sheet_candidates[0]))
        grid: list[list[str]] = []
        for row_el in ws_root.iter():
            if not (row_el.tag.endswith("}row") or row_el.tag == "row"):
                continue
            cells_map: dict[int, str] = {}
            max_col = -1
            for c_el in row_el:
                if not (c_el.tag.endswith("}c") or c_el.tag == "c"):
                    continue
                col_idx = _col_letters_to_index(c_el.attrib.get("r", ""))
                if col_idx < 0:
                    col_idx = max_col + 1
                max_col = max(max_col, col_idx)
                cell_type = c_el.attrib.get("t", "")
                val = ""
                if cell_type == "inlineStr":
                    val = "".join(
                        (t.text or "")
                        for t in c_el.iter()
                        if t.tag.endswith("}t") or t.tag == "t"
                    )
                else:
                    v_el = next(
                        (ch for ch in c_el if ch.tag.endswith("}v") or ch.tag == "v"),
                        None,
                    )
                    if v_el is not None and v_el.text is not None:
                        if cell_type == "s":
                            try:
                                val = shared_strings[int(v_el.text)]
                            except (ValueError, IndexError):
                                val = ""
                        else:
                            val = v_el.text
                cells_map[col_idx] = val.strip()
            if max_col >= 0:
                grid.append([cells_map.get(i, "") for i in range(max_col + 1)])
            if len(grid) > MAX_IMPORT_ROWS + 1:
                break

    if len(grid) < 2:
        raise SpreadsheetImportError("XLSX must contain a header row and at least one data row.")

    headers = [h.strip().lower() for h in grid[0]]
    rows: list[dict[str, str]] = []
    for raw in grid[1 : MAX_IMPORT_ROWS + 1]:
        if not any(cell.strip() for cell in raw):
            continue
        row = {
            headers[i]: (raw[i].strip() if i < len(raw) else "")
            for i in range(len(headers))
            if headers[i]
        }
        rows.append(row)
    return rows


def parse_spreadsheet_rows(raw_bytes: bytes, filename: str) -> list[dict[str, str]]:
    """Parse uploaded CSV or XLSX bytes into normalized lowercase-header row dicts."""
    if len(raw_bytes) > MAX_IMPORT_BYTES:
        raise SpreadsheetImportError("File is too large (max 2 MB).")

    lower = (filename or "").lower()
    if lower.endswith(".xlsx"):
        return _parse_xlsx(raw_bytes)
    if lower.endswith(".csv"):
        return _parse_csv(raw_bytes)
    raise SpreadsheetImportError("Only .csv and .xlsx files are supported.")
