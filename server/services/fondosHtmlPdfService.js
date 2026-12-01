'use strict';
const { showPdfLogo } = require('../config/pdfBranding');

const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');
const { normalizeLanguage } = require('./fondosPdfI18n');
const { esc, fmtDate } = require('../utils/kycHtmlPdfShared');

/**
 * Opciones de origen de fondos del formato 2026 (Source of Funds / Accounting records).
 * El formulario del cliente guarda los nombres largos ("Bienes personales") y el del
 * administrador los cortos ("bienes"): ambos se reconocen para que ningún trámite pierda sus marcas.
 */
const FUNDS_OPTIONS = [
  { aliases: ['bienes', 'bienes personales'], label: 'Personal Assets / Bienes personales' },
  { aliases: ['inversiones', 'inversiones financieras'], label: 'Financial Investments / Inversiones Financieras' },
  { aliases: ['negocios'], label: 'Business / Negocios' },
  { aliases: ['prestamos', 'préstamos'], label: 'Loans / Préstamos' },
  { aliases: ['herencia', 'herencia o fondo fiduciario'], label: 'Inheritance or Trust Funds / Herencia o Fondo Fiduciario' },
];
/** Opción del formato anterior: solo se imprime si un trámite antiguo la tenía marcada. */
const LEGACY_FUNDS_OPTIONS = [
  { aliases: ['otras', 'otras formas de ingresos', 'otras formas de ingreso'], label: 'Other forms of income / Otras formas de ingresos' },
];

function toDataUri(filePath) {
  const ext = String(path.extname(filePath) || '').toLowerCase();
  const mimeMap = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
  const mime = mimeMap[ext];
  if (!mime) return '';
  return `data:${mime};base64,${fs.readFileSync(filePath).toString('base64')}`;
}

const norm = (v) => String(v || '').trim().toLowerCase();

function selectedFunds(data) {
  return new Set((Array.isArray(data.fundsSource) ? data.fundsSource : []).map(norm));
}

function fundsLines(data) {
  const sel = selectedFunds(data);
  const isOn = (opt) => opt.aliases.some((a) => sel.has(a));
  const opts = [...FUNDS_OPTIONS, ...LEGACY_FUNDS_OPTIONS.filter(isOn)];
  return opts
    .map((opt) => `<div class="chk-line"><span class="box${isOn(opt) ? ' on' : ''}"></span>${esc(opt.label)}</div>`)
    .join('');
}

const v = (x) => esc(x == null ? '' : String(x));

/**
 * PDF fiel al formato "2026 Source of Funds & Accounting Records (Esp-Eng)": un solo documento
 * bilingüe (inglés // español), igual para ambos idiomas de la aplicación.
 */
function buildFondosPdfInnerHtml(data = {}, options = {}) {
  void options; // mismo documento bilingüe para ES y EN
  const row = (label, value) => `<tr><td class="lbl">${label}</td><td class="val">${value}</td></tr>`;
  return `
    <div class="title">Source of Funds Declaration and Accounting records / Formulario de Declaración de Origen de Fondos y Registros Contables</div>
    <div class="title-rule"></div>

    <table class="grid main"><colgroup><col style="width:45.8%"/><col style="width:54.2%"/></colgroup><tbody>
      ${row('Name of the company / Nombre de la Compañía:', v(data.companyName))}
      ${row('Company’s activities // Actividades de la Compañía:', v(data.activities))}
      ${row('Country where the activities are carry out // País(es) en el cual conduce sus actividades:', v(data.country))}
      ${row('Name of the Beneficial Owner // Nombre del Beneficiario Final:', v(data.beneficiaryName))}
      ${row('Date of Birth // Fecha de Nacimiento:', v(fmtDate(data.birthDate)))}
      ${row('Place of Birth // Lugar de Nacimiento:', v(data.birthPlace))}
      ${row('Address / Domicilio:', v(data.address))}
    </tbody></table>

    <div class="sec">1. Source of Funds and status</div>
    <p class="txt">The origin of the money used for the formation of this Company // Foundation comes from:// El origen del dinero utilizado para la formación de esta Compañía // Fundacion proviene de:</p>
    <div class="funds">${fundsLines(data)}</div>
    <div class="specify">Please specify / favor especificar:</div>
    <div class="specify-val">${v(data.fundsOther)}</div>

    <div class="sec sec2">2. Accounting records Custody Information // Custodia de los Registros Contables</div>
    <p class="txt">According to Law 52 of October 27, 2016 "Which establishes the obligation to maintain accounting records for certain legal persons and dictates other provisions," the person responsible for the custody of accounting records and supporting documentation of the Company is / De acuerdo a la Ley 52 del 27 de octubre de 2016 “Que establece la obligación de mantener registros contables para determindas personas jurídicas y dicta otras disposiciones,” la persona encargada de la custodia de los registros contables y documentación de respaldo de la Compañía es:</p>

    <table class="grid custody"><colgroup><col style="width:50.1%"/><col style="width:49.9%"/></colgroup><tbody>
      ${row('Name // Nombre:', v(data.custodyName))}
      ${row('Telephone // Teléfono:', v(data.custodyPhone))}
      ${row('Email // Correo Electrónico:', v(data.custodyEmail))}
    </tbody></table>

    <p class="txt b">That such accounting records and supporting documents are maintained in custody at the following address: // Que dichos registros contables y documentos de respaldo se mantienen bajo custodia en la siguiente dirección:</p>

    <table class="grid addr"><colgroup><col style="width:14.7%"/><col style="width:85.3%"/></colgroup><tbody>
      ${row('Address', v(data.custodyAddress))}
    </tbody></table>

    <div class="page2">
      <p class="decl">I/We declare that the origin of funds and goods linked to the services provided by the firm and its associates derive from legitimate sources and without criminal origin. I/We also confirm that the information provided above is true, and that you are authorized to provide any information for due diligence purposes to regulatory entities if required by them. We also agree to notify you regarding any changes in the information previously provided.</p>
      <p class="decl">Yo/ Nosotros declaro/declaramos que el origen de los fondos y bienes vinculados a los servicios prestados por La firma y sus afiliados derivan de fuentes legitimas y sin origen criminal. También confirmo/confirmamos que la información antes proporcionada es veraz, y que ustedes están autorizados a aportar cualquier información por propósitos de debida diligencia a las entidades reguladoras de ser requerida por ellos. Nosotros también acordamos notificarles respecto a cualquier cambio en la información antes proporcionada.</p>
      <div class="sig sig-first"><span class="sig-lbl">Signature // Firma&nbsp;&nbsp;&nbsp;:</span><span class="sig-val"></span></div>
      <div class="sig"><span class="sig-lbl">Name // Nombre:</span><span class="sig-val">${v(data.signerName)}</span></div>
      <div class="sig"><span class="sig-lbl">Date // Fecha:</span><span class="sig-val">${v(fmtDate(data.date))}</span></div>
    </div>
  `.replace(/\n\s*\n/g, '\n');
}

class FondosHtmlPdfService {
  async generatePdf(data = {}, options = {}) {
    let browser = null;
    try {
      const rootDir = process.cwd().includes('server') ? path.join(process.cwd(), '..') : process.cwd();
      let logoDataUri = '';
      const logoPath = path.join(rootDir, 'templates', 'logo_empresa.png');
      if (showPdfLogo() && fs.existsSync(logoPath)) logoDataUri = toDataUri(logoPath);

      const lang = normalizeLanguage(options.language || data.language);
      const inner = buildFondosPdfInnerHtml(data, { language: lang });

      const html = `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <style>
    @page { size: Letter; }
    * { box-sizing: border-box; }
    /* Formato original: Arial (Liberation Sans en el servidor), título 14 pt, etiquetas 10 pt negrita cursiva. */
    body { font-family: Arial, 'Liberation Sans', Helvetica, sans-serif; font-size: 10pt; line-height: 1.15; color: #000; margin: 0; padding: 0; }
    .title { font-weight: 700; font-size: 14pt; text-align: center; line-height: 1.15; margin: 0 14pt; }
    .title-rule { border-top: 1.5pt solid #000; margin: 3pt 5pt 18pt 6pt; }
    .grid { width: 100%; border-collapse: collapse; table-layout: fixed; }
    .grid td { border: 0.75pt solid #000; padding: 0.5pt 5pt; vertical-align: top; }
    .grid .lbl { font-weight: 700; font-style: italic; }
    .main td { height: 23.5pt; }
    .main tr:nth-child(n+5) td { height: 12.5pt; }
    .sec { font-weight: 700; font-style: italic; margin: 15pt 0 0 6pt; }
    .sec2 { margin-top: 22pt; }
    .txt { margin: 14pt 0 0 6pt; line-height: 1.17; }
    .txt.b { font-weight: 700; margin: 15pt 0 9pt 6pt; }
    .funds { margin: 12pt 0 0 10pt; }
    .chk-line { line-height: 1.15; }
    .box { display: inline-block; width: 8pt; height: 8pt; border: 0.75pt solid #000; margin-right: 3pt; vertical-align: -0.5pt; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .box.on { background: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'><path d='M1 1L7 7M7 1L1 7' stroke='%23000' stroke-width='1.2' stroke-linecap='round'/></svg>") center / 100% 100% no-repeat; }
    .specify { font-style: italic; margin: 15pt 0 0 6pt; }
    .specify-val { margin: 3pt 0 0 6pt; min-height: 12pt; white-space: pre-wrap; }
    .custody { margin-top: 18pt; }
    .custody td { height: 14.5pt; }
    .addr td { height: 15pt; }
    .page2 { page-break-before: always; break-before: page; padding: 0 0 0 6pt; }
    .page2 .decl { margin-right: 12pt; }
    .decl { font-style: italic; margin: 0 0 13pt; line-height: 1.17; }
    .sig { display: flex; align-items: flex-end; border-bottom: 0.75pt solid #000; margin-right: 0; height: 27pt; padding-bottom: 2pt; }
    .sig-first { margin-top: 48pt; height: 38pt; }
    .sig-lbl { white-space: nowrap; }
    .sig-val { margin-left: 8pt; }
  </style>
</head>
<body>${inner}</body>
</html>`;

      browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });
      const page = await browser.newPage();
      await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 1 });
      await page.setContent(html, { waitUntil: 'domcontentloaded', timeout: 60000 });

      // Logo centrado arriba en cada página, como el formato original (108 x 33 pt a 36 pt del borde).
      const headerTemplate = logoDataUri
        ? `<div style="width:100%;text-align:center;padding-top:30pt;margin:0;"><img src="${logoDataUri}" style="width:108pt;height:auto;display:inline-block;" /></div>`
        : '<div style="font-size:1px;">&nbsp;</div>';
      const footerTemplate = '<div style="font-size:1px;">&nbsp;</div>';

      const pdfBytes = await page.pdf({
        format: 'Letter',
        printBackground: true,
        scale: 1,
        margin: { top: '1.48in', bottom: '0.5in', left: '0.917in', right: '0.764in' },
        displayHeaderFooter: true,
        headerTemplate,
        footerTemplate,
      });
      return Buffer.isBuffer(pdfBytes) ? pdfBytes : Buffer.from(pdfBytes);
    } finally {
      if (browser) await browser.close();
    }
  }
}

module.exports = {
  buildFondosPdfInnerHtml,
  generatePdf: (data, options) => new FondosHtmlPdfService().generatePdf(data, options),
};
