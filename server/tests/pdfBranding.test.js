'use strict';

/** Logo en los PDF: retirado por gerencia (2026-12-01); se reactiva solo con PDF_SHOW_LOGO=true. */
const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert');
const { showPdfLogo } = require('../config/pdfBranding');
const { buildKycePdfInnerHtml } = require('../services/kyceHtmlPdfService');

describe('Logo en los PDF de formularios', () => {
  const prev = process.env.PDF_SHOW_LOGO;
  afterEach(() => { if (prev === undefined) delete process.env.PDF_SHOW_LOGO; else process.env.PDF_SHOW_LOGO = prev; });

  it('por defecto NO se muestra', () => {
    delete process.env.PDF_SHOW_LOGO;
    assert.equal(showPdfLogo(), false);
    process.env.PDF_SHOW_LOGO = 'false';
    assert.equal(showPdfLogo(), false);
  });

  it('se puede volver a activar con PDF_SHOW_LOGO=true', () => {
    process.env.PDF_SHOW_LOGO = 'true';
    assert.equal(showPdfLogo(), true);
  });

  it('sin logo, el PDF de KYC Entities no lleva imagen pero conserva su espacio', () => {
    const html = buildKycePdfInnerHtml({ legalName: 'X' }, { language: 'en' });
    assert.doesNotMatch(html, /<img/);
    assert.match(html, /<div class="logo"><\/div>/);
  });
});
