/* Escola de Pioneiros: regras e Excel gerados somente no computador. */
(function (root) {
  "use strict";

  const MONTHS = {
    janeiro: 1, fevereiro: 2, marco: 3, abril: 4, maio: 5, junho: 6,
    julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12,
    january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
    july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
    enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6,
    julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12,
  };

  const clean = (value) => String(value ?? "").replace(/\s+/g, " ").trim();
  const fold = (value) => clean(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const pad = (value) => String(value).padStart(2, "0");
  // O JW Hub escreve "Nenhum(a)" quando o campo não tem valor.
  const NO_VALUE = /^(?:(?:nenhum|nenhuma|ninguno|ninguna)(?:\s*(?:\([ao]s?\)|\/[ao]s?))?|none|n\/a|na|nunca|nunca cursou|never|[-–—]+)$/;
  /** Texto do campo, ou vazio quando o JW Hub informa que não há valor. */
  const fieldText = (raw) => {
    const text = clean(raw);
    return NO_VALUE.test(fold(text).replace(/\s*\.+$/, "")) ? "" : text;
  };

  function validDate(year, month, day) {
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
    if (year < 1900 || year > 2200 || month < 1 || month > 12 || day < 1 || day > 31) return null;
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
    return { year, month, day };
  }

  /** Aceita dd/mm/aaaa, aaaa-mm-dd e datas por extenso em português, inglês e espanhol. */
  function parseDate(raw) {
    const text = clean(raw).replace(/\s*\(\d+(?:[.,]\d+)?\)\s*$/, "");
    if (!text) return null;
    let match = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:T|\s|$)/);
    if (match) return validDate(Number(match[1]), Number(match[2]), Number(match[3]));
    match = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (match) return validDate(Number(match[3]), Number(match[2]), Number(match[1]));
    const folded = fold(text).replace(/,/g, " ");
    match = folded.match(/^(\d{1,2})\s+(?:de\s+)?([a-z]+)\s+(?:de\s+)?(\d{4})$/);
    if (match) return validDate(Number(match[3]), MONTHS[match[2]] ?? 0, Number(match[1]));
    match = folded.match(/^([a-z]+)\s+(\d{1,2})\s+(\d{4})$/);
    if (match) return validDate(Number(match[3]), MONTHS[match[1]] ?? 0, Number(match[2]));
    return null;
  }

  function valueOf(date) {
    return Date.UTC(date.year, date.month - 1, date.day);
  }

  function compare(a, b) {
    return valueOf(a) - valueOf(b);
  }

  function daysInMonth(year, month) {
    return new Date(Date.UTC(year, month, 0)).getUTCDate();
  }

  function addYears(date, years) {
    const year = date.year + years;
    return { year, month: date.month, day: Math.min(date.day, daysInMonth(year, date.month)) };
  }

  function formatDate(date) {
    return date ? `${pad(date.day)}/${pad(date.month)}/${date.year}` : "";
  }

  function displayDate(raw) {
    const date = parseDate(raw);
    return date ? formatDate(date) : clean(raw);
  }

  function decimal(value) {
    return Number.isFinite(value) ? Math.round(value * 10) / 10 : null;
  }

  function ageAtSchool(age, readAt, schoolDate) {
    if (!Number.isFinite(age)) return null;
    const days = (valueOf(schoolDate) - valueOf(readAt)) / 86400000;
    return decimal(age + days / 365.2425);
  }

  /**
   * status: eligible = apto; check = precisa de conferência; excluded = não atende e não entra no arquivo.
   * Menor de 18 não é excluído: fica em Conferir porque só pode cursar acompanhado pelos pais.
   */
  function evaluate(person, schoolDate, readAt) {
    const projectedAge = ageAtSchool(person.age, readAt, schoolDate);
    const checks = [];
    const exclusions = [];
    if (projectedAge === null) {
      checks.push("Idade não informada: confirme se terá 18 anos na data da escola.");
    } else if (projectedAge < 18) {
      checks.push("Terá menos de 18 anos: só pode cursar acompanhado pelos pais.");
    } else if (projectedAge < 19) {
      checks.push("Está perto de 18 anos: confirme a data de nascimento, pois a idade do JW Hub é aproximada.");
    }

    const startText = fieldText(person.pioneerStart);
    const start = parseDate(startText);
    if (!startText) {
      checks.push("Início como pioneiro regular não informado: confirme o tempo de serviço.");
    } else if (!start) {
      checks.push("Data de início como pioneiro regular não reconhecida: confira no JW Hub.");
    } else {
      const oneYear = addYears(start, 1);
      const septemberBefore = { year: schoolDate.year - 1, month: 9, day: 30 };
      if (compare(oneYear, schoolDate) > 0 && compare(start, septemberBefore) > 0) {
        exclusions.push("Não completa 1 ano de pioneiro na data da escola e começou depois de setembro do ano anterior.");
      }
    }

    const lastSchoolText = fieldText(person.lastSchool);
    const lastSchool = parseDate(lastSchoolText);
    if (person.lastSchoolKnown === false) {
      checks.push("Campo da última Escola de Pioneiros não encontrado: confirme se nunca cursou.");
    } else if (lastSchoolText && !lastSchool) {
      checks.push("Data da última Escola de Pioneiros não reconhecida: confira no JW Hub.");
    } else if (lastSchool && compare(addYears(lastSchool, 5), schoolDate) > 0) {
      exclusions.push("Não completará 5 anos desde a última Escola de Pioneiros na data informada.");
    }

    const status = exclusions.length ? "excluded" : checks.length ? "check" : "eligible";
    return { ...person, projectedAge, status, reason: [...checks, ...exclusions].join(" ") };
  }

  function byCongregationAndName(a, b) {
    const congregation = clean(a.congregation).localeCompare(clean(b.congregation), "pt-BR", { sensitivity: "base" });
    return congregation || clean(a.fullName).localeCompare(clean(b.fullName), "pt-BR", { sensitivity: "base" });
  }

  function buildSchoolData(result, options) {
    if (!result?.canExport) throw new Error("Carregue a lista completa e confira a página antes de gerar o Excel.");
    const schoolDate = parseDate(options?.schoolDate);
    const readAt = parseDate(options?.createdAt);
    if (!schoolDate) throw new Error("Informe uma data válida para a próxima escola.");
    if (!readAt) throw new Error("Não foi possível confirmar a data da leitura.");
    const people = Array.isArray(result?.schoolPeople) ? result.schoolPeople : [];
    const evaluated = people.map((person) => evaluate(person, schoolDate, readAt));
    const eligible = evaluated.filter((person) => person.status === "eligible").sort(byCongregationAndName);
    const check = evaluated.filter((person) => person.status === "check").sort(byCongregationAndName);
    const excludedCount = evaluated.filter((person) => person.status === "excluded").length;
    const totals = new Map();
    for (const person of [...eligible, ...check]) {
      const key = `${person.congregation}|${person.number ?? ""}`;
      if (!totals.has(key)) totals.set(key, { congregation: person.congregation, number: person.number ?? "", eligible: 0, check: 0 });
      const total = totals.get(key);
      if (person.status === "eligible") total.eligible++;
      else total.check++;
    }
    return {
      schoolDate,
      readAt,
      eligible,
      check,
      excludedCount,
      congregations: [...totals.values()].sort((a, b) => clean(a.congregation).localeCompare(clean(b.congregation), "pt-BR", { sensitivity: "base" })),
    };
  }

  const ELIGIBLE_HEADERS = [
    "Nome completo", "Congregação", "Início como pioneiro regular", "Última Escola de Pioneiros",
    "Telefone", "E-mail", "Idade estimada na escola", "Número", "Designação", "Sexo",
  ];
  const CHECK_HEADERS = [
    "Nome completo", "Congregação", "Idade estimada na escola", "Início como pioneiro regular",
    "Telefone", "E-mail", "Última Escola de Pioneiros", "Motivo", "Número", "Designação", "Sexo",
  ];
  const ELIGIBLE_COLS = [34, 28, 26, 26, 20, 32, 24, 12, 22, 14];
  const CHECK_COLS = [34, 28, 24, 26, 20, 32, 26, 64, 12, 22, 14];
  const ELIGIBLE_ALIGN = ["left", "left", "center", "center", "left", "left", "center", "center", "left", "center"];
  const CHECK_ALIGN = ["left", "left", "center", "center", "left", "left", "center", "left", "center", "left", "center"];
  const CONG_PALETTE = [
    "FFE8F4F8", "FFEAF6EE", "FFFEF6E4", "FFF3EEFA", "FFFDEEEF", "FFE6F5F3",
    "FFF4F6E6", "FFFFF0E6", "FFEEF1FA", "FFF7EEF4", "FFEAF2EC", "FFF5F1E8",
  ];

  const congKey = (item) => `${item.congregation}|${item.number ?? ""}`;
  const formatLastSchool = (person) => (
    person.lastSchoolKnown === false ? "Não informado"
      : !fieldText(person.lastSchool) ? "Nunca cursou"
        : displayDate(person.lastSchool)
  );

  const roleText = (person) => (person.role === "elder" ? "Ancião" : person.role === "ms" ? "Servo ministerial" : "");
  const sexText = (person) => (person.sex === "m" || person.role === "elder" || person.role === "ms" ? "Masculino" : person.sex === "f" ? "Feminino" : "");

  /** Arquivo próprio para importar no Visita SC: só Aptos e Conferir, como o Excel. */
  function buildSchoolFile(data) {
    const item = (status) => (person) => ({
      status,
      fullName: person.fullName,
      congregation: person.congregation,
      number: person.number ?? "",
      role: person.role || "",
      sex: person.sex || "",
      age: person.projectedAge,
      pioneerStart: displayDate(fieldText(person.pioneerStart)),
      lastSchool: formatLastSchool(person),
      phone: fieldText(person.phone),
      email: fieldText(person.email),
      reason: status === "check" ? person.reason : "",
    });
    return {
      format: "visita-sc-jwhub-pioneer-school",
      version: 1,
      schoolDate: formatDate(data.schoolDate),
      readAt: formatDate(data.readAt),
      people: [...data.eligible.map(item("eligible")), ...data.check.map(item("check"))],
    };
  }

  function eligibleRow(person) {
    return [
      person.fullName, person.congregation, displayDate(fieldText(person.pioneerStart)), formatLastSchool(person),
      fieldText(person.phone), fieldText(person.email), person.projectedAge ?? "", person.number ?? "", roleText(person), sexText(person),
    ];
  }

  function checkRow(person) {
    return [
      person.fullName, person.congregation, person.projectedAge ?? "", displayDate(fieldText(person.pioneerStart)),
      fieldText(person.phone), fieldText(person.email), formatLastSchool(person), person.reason, person.number ?? "", roleText(person), sexText(person),
    ];
  }

  // Estilos fixos (indices em xl/styles.xml):
  // 0 default | 1 title | 2 subtitle | 3 header | 4 infoLabel | 5 infoValue
  // 6 + color*3 + 0 = cong left | +1 = cong center | +2 = cong left wrap
  const STYLE_TITLE = 1;
  const STYLE_SUBTITLE = 2;
  const STYLE_HEADER = 3;
  const STYLE_INFO_LABEL = 4;
  const STYLE_INFO_VALUE = 5;
  const congStyle = (colorIndex, align, wrap) => 6 + colorIndex * 3 + (wrap ? 2 : align === "center" ? 1 : 0);

  function colLetter(index) {
    let n = index + 1;
    let out = "";
    while (n > 0) {
      const rem = (n - 1) % 26;
      out = String.fromCharCode(65 + rem) + out;
      n = Math.floor((n - 1) / 26);
    }
    return out;
  }

  function makeCell(value, style) {
    if (typeof value === "number" && Number.isFinite(value)) return { t: "n", v: value, s: style };
    return { t: "s", v: String(value ?? ""), s: style };
  }

  function makeSheet(grid, widths, options) {
    const sheet = { "!cols": widths.map((wch) => ({ wch })), "!rows": options.heights ?? [], "!freeze": options.freeze ?? 0, "!merges": options.merges ?? [] };
    const maxCol = Math.max(widths.length, ...grid.map((row) => row.length));
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        if (grid[r][c]) sheet[`${colLetter(c)}${r + 1}`] = grid[r][c];
      }
    }
    sheet["!ref"] = `A1:${colLetter(Math.max(maxCol - 1, 0))}${Math.max(grid.length, 1)}`;
    if (options.autofilter && grid.length > 1) sheet["!autofilter"] = { ref: `A1:${colLetter(maxCol - 1)}${grid.length}` };
    sheet._grid = grid;
    return sheet;
  }

  function buildListSheet(people, headers, widths, aligns, rowFn, colorMap, wrapLast) {
    const grid = [headers.map((text) => makeCell(text, STYLE_HEADER))];
    const heights = [28];
    for (const person of people) {
      const colorIndex = colorMap.get(congKey(person)) ?? 0;
      const values = rowFn(person);
      grid.push(values.map((val, idx) => makeCell(val, congStyle(colorIndex, aligns[idx], wrapLast && headers[idx] === "Motivo"))));
      heights.push(wrapLast ? 28 : 22);
    }
    return makeSheet(grid, widths, { heights, freeze: 1, autofilter: true });
  }

  function buildWorkbook(data) {
    const colorMap = new Map();
    data.congregations.forEach((item, index) => colorMap.set(congKey(item), index % CONG_PALETTE.length));
    const summaryGrid = [
      [makeCell("Escola de Pioneiros — lista organizada", STYLE_TITLE), makeCell("", STYLE_TITLE), makeCell("", STYLE_TITLE), makeCell("", STYLE_TITLE)],
      [makeCell("Data da próxima escola", STYLE_INFO_LABEL), makeCell(formatDate(data.schoolDate), STYLE_INFO_VALUE)],
      [makeCell("Data da leitura", STYLE_INFO_LABEL), makeCell(formatDate(data.readAt), STYLE_INFO_VALUE)],
      [makeCell("Aptos", STYLE_INFO_LABEL), makeCell(data.eligible.length, STYLE_INFO_VALUE)],
      [makeCell("Conferir", STYLE_INFO_LABEL), makeCell(data.check.length, STYLE_INFO_VALUE)],
      [makeCell("Fora da lista por não atenderem aos requisitos", STYLE_INFO_LABEL), makeCell(data.excludedCount, STYLE_INFO_VALUE)],
      [],
      [makeCell("Totais por congregação", STYLE_SUBTITLE), makeCell("", STYLE_SUBTITLE), makeCell("", STYLE_SUBTITLE), makeCell("", STYLE_SUBTITLE)],
      ["Congregação", "Número", "Aptos", "Conferir"].map((text) => makeCell(text, STYLE_HEADER)),
      ...data.congregations.map((item) => {
        const colorIndex = colorMap.get(congKey(item)) ?? 0;
        return [
          makeCell(item.congregation, congStyle(colorIndex, "left", false)),
          makeCell(item.number, congStyle(colorIndex, "center", false)),
          makeCell(item.eligible, congStyle(colorIndex, "center", false)),
          makeCell(item.check, congStyle(colorIndex, "center", false)),
        ];
      }),
    ];
    const summaryHeights = [30, 22, 22, 22, 22, 22, 12, 24, 26, ...data.congregations.map(() => 22)];
    const summary = makeSheet(summaryGrid, [48, 20, 14, 14], { heights: summaryHeights, merges: ["A1:D1", "A8:D8"] });
    const eligible = buildListSheet(data.eligible, ELIGIBLE_HEADERS, ELIGIBLE_COLS, ELIGIBLE_ALIGN, eligibleRow, colorMap, false);
    const check = buildListSheet(data.check, CHECK_HEADERS, CHECK_COLS, CHECK_ALIGN, checkRow, colorMap, true);
    return { SheetNames: ["Resumo", "Aptos", "Conferir"], Sheets: { Resumo: summary, Aptos: eligible, Conferir: check } };
  }

  const escapeXml = (text) => String(text ?? "")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

  function utf8(text) {
    const bytes = [];
    for (let i = 0; i < text.length; i++) {
      let cp = text.charCodeAt(i);
      if (cp >= 0xD800 && cp <= 0xDBFF && i + 1 < text.length) {
        const next = text.charCodeAt(i + 1);
        if (next >= 0xDC00 && next <= 0xDFFF) { cp = 0x10000 + ((cp - 0xD800) << 10) + (next - 0xDC00); i++; }
      }
      if (cp < 0x80) bytes.push(cp);
      else if (cp < 0x800) bytes.push(0xC0 | (cp >> 6), 0x80 | (cp & 0x3F));
      else if (cp < 0x10000) bytes.push(0xE0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3F), 0x80 | (cp & 0x3F));
      else bytes.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3F), 0x80 | ((cp >> 6) & 0x3F), 0x80 | (cp & 0x3F));
    }
    return new Uint8Array(bytes);
  }

  function stylesXml() {
    const fonts = [
      '<font><sz val="11"/><color rgb="FF1E293B"/><name val="Calibri"/></font>',
      '<font><b/><sz val="14"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>',
      '<font><b/><sz val="11"/><color rgb="FF134E4A"/><name val="Calibri"/></font>',
      '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>',
      '<font><b/><sz val="11"/><color rgb="FF1E293B"/><name val="Calibri"/></font>',
    ];
    const fills = [
      '<fill><patternFill patternType="none"/></fill>',
      '<fill><patternFill patternType="gray125"/></fill>',
      '<fill><patternFill patternType="solid"><fgColor rgb="FF134E4A"/><bgColor indexed="64"/></patternFill></fill>',
      '<fill><patternFill patternType="solid"><fgColor rgb="FFD9ECEA"/><bgColor indexed="64"/></patternFill></fill>',
      '<fill><patternFill patternType="solid"><fgColor rgb="FFF8FAFC"/><bgColor indexed="64"/></patternFill></fill>',
      '<fill><patternFill patternType="solid"><fgColor rgb="FFFFFFFF"/><bgColor indexed="64"/></patternFill></fill>',
      ...CONG_PALETTE.map((rgb) => `<fill><patternFill patternType="solid"><fgColor rgb="${rgb}"/><bgColor indexed="64"/></patternFill></fill>`),
    ];
    const borders = [
      '<border><left/><right/><top/><bottom/><diagonal/></border>',
      '<border><left style="thin"><color rgb="FFCBD5E1"/></left><right style="thin"><color rgb="FFCBD5E1"/></right><top style="thin"><color rgb="FFCBD5E1"/></top><bottom style="thin"><color rgb="FFCBD5E1"/></bottom><diagonal/></border>',
    ];
    const xfs = [
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>',
      '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>',
      '<xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>',
      '<xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>',
      '<xf numFmtId="0" fontId="4" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>',
      '<xf numFmtId="0" fontId="0" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>',
    ];
    for (let i = 0; i < CONG_PALETTE.length; i++) {
      const fillId = 6 + i;
      xfs.push(
        `<xf numFmtId="0" fontId="0" fillId="${fillId}" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>`,
        `<xf numFmtId="0" fontId="0" fillId="${fillId}" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`,
        `<xf numFmtId="0" fontId="0" fillId="${fillId}" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>`,
      );
    }
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="${fonts.length}">${fonts.join("")}</fonts><fills count="${fills.length}">${fills.join("")}</fills><borders count="${borders.length}">${borders.join("")}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join("")}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  }

  function sheetXml(sheet) {
    const cols = sheet["!cols"].map((col, idx) => `<col min="${idx + 1}" max="${idx + 1}" width="${col.wch}" customWidth="1"/>`).join("");
    const pane = sheet["!freeze"] ? `<pane ySplit="${sheet["!freeze"]}" topLeftCell="A${sheet["!freeze"] + 1}" activePane="bottomLeft" state="frozen"/>` : "";
    const rows = sheet._grid.map((row, r) => {
      const ht = sheet["!rows"][r];
      const attrs = ht ? ` ht="${ht}" customHeight="1"` : "";
      const cells = row.map((cell, c) => {
        if (!cell) return "";
        const ref = `${colLetter(c)}${r + 1}`;
        if (cell.t === "n") return `<c r="${ref}" t="n" s="${cell.s}"><v>${cell.v}</v></c>`;
        return `<c r="${ref}" t="inlineStr" s="${cell.s}"><is><t xml:space="preserve">${escapeXml(cell.v)}</t></is></c>`;
      }).join("");
      return `<row r="${r + 1}"${attrs}>${cells}</row>`;
    }).join("");
    const merges = sheet["!merges"].length ? `<mergeCells count="${sheet["!merges"].length}">${sheet["!merges"].map((ref) => `<mergeCell ref="${ref}"/>`).join("")}</mergeCells>` : "";
    const filter = sheet["!autofilter"] ? `<autoFilter ref="${sheet["!autofilter"].ref}"/>` : "";
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="${sheet["!ref"]}"/><sheetViews><sheetView workbookViewId="0">${pane}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="20"/><cols>${cols}</cols><sheetData>${rows}</sheetData>${merges}${filter}</worksheet>`;
  }

  function writeXlsx(workbook) {
    const CFB = root.XLSX?.CFB;
    if (!CFB) throw new Error("O gerador de Excel não foi carregado.");
    const cfb = CFB.utils.cfb_new();
    const names = workbook.SheetNames;
    const add = (path, xml) => CFB.utils.cfb_add(cfb, path, utf8(xml));
    add("/[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${names.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`);
    add("/_rels/.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
    add("/xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((name, i) => `<sheet name="${escapeXml(name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`);
    add("/xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${names.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${names.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
    add("/xl/styles.xml", stylesXml());
    names.forEach((name, i) => add(`/xl/worksheets/sheet${i + 1}.xml`, sheetXml(workbook.Sheets[name])));
    return new Uint8Array(CFB.write(cfb, { type: "array", fileType: "zip", compression: true }));
  }

  root.VisitaScPioneerSchool = { parseDate, formatDate, addYears, evaluate, buildSchoolData, buildSchoolFile, buildWorkbook, writeXlsx };
})(globalThis);
