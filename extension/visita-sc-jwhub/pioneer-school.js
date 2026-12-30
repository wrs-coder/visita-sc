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

    const startText = clean(person.pioneerStart);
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

    const lastSchoolText = clean(person.lastSchool);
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

  const HEADERS = ["Nome completo", "Congregação", "Número", "Idade na leitura", "Idade estimada na escola", "Início como pioneiro regular", "Última Escola de Pioneiros", "Telefone", "E-mail"];

  function personRow(person) {
    return [
      person.fullName,
      person.congregation,
      person.number ?? "",
      Number.isFinite(person.age) ? person.age : "",
      person.projectedAge ?? "",
      displayDate(person.pioneerStart),
      clean(person.lastSchool) ? displayDate(person.lastSchool) : person.lastSchoolKnown === false ? "Não informado" : "Nunca cursou",
      clean(person.phone),
      clean(person.email),
    ];
  }

  function listSheet(people, withReason) {
    const XLSX = root.XLSX;
    const rows = [withReason ? [...HEADERS, "Motivo"] : HEADERS];
    for (const person of people) rows.push(withReason ? [...personRow(person), person.reason] : personRow(person));
    const sheet = XLSX.utils.aoa_to_sheet(rows);
    sheet["!cols"] = [
      { wch: 34 }, { wch: 28 }, { wch: 12 }, { wch: 16 }, { wch: 22 },
      { wch: 25 }, { wch: 25 }, { wch: 20 }, { wch: 32 }, ...(withReason ? [{ wch: 70 }] : []),
    ];
    if (rows.length > 1) sheet["!autofilter"] = { ref: `A1:${withReason ? "J" : "I"}${rows.length}` };
    return sheet;
  }

  function buildWorkbook(data) {
    const XLSX = root.XLSX;
    if (!XLSX) throw new Error("O gerador de Excel não foi carregado.");
    const workbook = XLSX.utils.book_new();
    const summaryRows = [
      ["Escola de Pioneiros — lista organizada"],
      ["Data da próxima escola", formatDate(data.schoolDate)],
      ["Data da leitura", formatDate(data.readAt)],
      ["Aptos", data.eligible.length],
      ["Conferir", data.check.length],
      ["Fora da lista por não atenderem aos requisitos", data.excludedCount],
      [],
      ["Totais por congregação"],
      ["Congregação", "Número", "Aptos", "Conferir"],
      ...data.congregations.map((item) => [item.congregation, item.number, item.eligible, item.check]),
    ];
    const summary = XLSX.utils.aoa_to_sheet(summaryRows);
    summary["!cols"] = [{ wch: 52 }, { wch: 24 }, { wch: 14 }, { wch: 14 }];
    XLSX.utils.book_append_sheet(workbook, summary, "Resumo");
    XLSX.utils.book_append_sheet(workbook, listSheet(data.eligible, false), "Aptos");
    XLSX.utils.book_append_sheet(workbook, listSheet(data.check, true), "Conferir");
    return workbook;
  }

  function writeXlsx(workbook) {
    if (!root.XLSX) throw new Error("O gerador de Excel não foi carregado.");
    return root.XLSX.write(workbook, { type: "array", bookType: "xlsx", compression: true });
  }

  root.VisitaScPioneerSchool = { parseDate, formatDate, addYears, evaluate, buildSchoolData, buildWorkbook, writeXlsx };
})(globalThis);
