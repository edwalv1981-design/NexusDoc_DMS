'use strict';

/**
 * Declaración de Origen de Fondos y Registros Contables — formato 2026 (Esp-Eng).
 * PDF bilingüe fiel al original; ningún trámite pierde sus datos ni sus marcas.
 */
const { describe, it } = require('node:test');
const assert = require('node:assert');
const { buildFondosPdfInnerHtml } = require('../services/fondosHtmlPdfService');

const BOX_ON = '<span class="box on"></span>';
const BOX_OFF = '<span class="box"></span>';
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

const sample = {
  companyName: 'Inversiones Atlántico S.A.', activities: 'Tenencia de inversiones', country: 'Panamá',
  beneficiaryName: 'María González', birthDate: '1985-03-15', birthPlace: 'Panamá', address: 'Calle 50',
  fundsSource: ['Bienes personales', 'Negocios'], fundsOther: 'Venta de inmueble',
  custodyName: 'Pedro Ruiz', custodyPhone: '5076000000', custodyEmail: 'p@e.com', custodyAddress: 'Calle 53 Este',
  signerName: 'María González', date: '2026-11-29',
};

describe('PDF Origen de Fondos (formato 2026 bilingüe)', () => {
  it('título, secciones y textos del formato original, en inglés y español', () => {
    const html = buildFondosPdfInnerHtml(sample, { language: 'es' });
    for (const s of [
      'Source of Funds Declaration and Accounting records / Formulario de Declaración de Origen de Fondos y Registros Contables',
      'Name of the company / Nombre de la Compañía:', 'Country where the activities are carry out // País(es) en el cual conduce sus actividades:',
      '1. Source of Funds and status', 'Please specify / favor especificar:',
      '2. Accounting records Custody Information // Custodia de los Registros Contables', 'According to Law 52 of October 27, 2016',
      'Name // Nombre:', 'Telephone // Teléfono:', 'Email // Correo Electrónico:', 'Address',
      'services provided by the firm and its associates', 'por La firma y sus afiliados',
      'Signature // Firma', 'Date // Fecha:',
    ]) assert.ok(html.includes(s), `falta: ${s}`);
    assert.doesNotMatch(html, /Law Tax Lawyers|Periodo fiscal|Fiscal year|Dirección de operaciones/);
  });

  it('el mismo documento bilingüe sale para ES y EN', () => {
    assert.equal(buildFondosPdfInnerHtml(sample, { language: 'es' }), buildFondosPdfInnerHtml(sample, { language: 'en' }));
  });

  it('imprime los datos del trámite', () => {
    const html = buildFondosPdfInnerHtml(sample);
    for (const v of ['Inversiones Atlántico S.A.', '15/03/1985', 'Venta de inmueble', 'Pedro Ruiz', 'Calle 53 Este', '29/11/2026']) {
      assert.ok(html.includes(v), `falta ${v}`);
    }
  });

  it('marca el origen de fondos con los nombres del cliente y con los del administrador', () => {
    const cliente = buildFondosPdfInnerHtml(sample);
    assert.ok(cliente.includes(`${BOX_ON}Personal Assets / Bienes personales`));
    assert.ok(cliente.includes(`${BOX_ON}Business / Negocios`));
    assert.ok(cliente.includes(`${BOX_OFF}Loans / Préstamos`));
    const admin = buildFondosPdfInnerHtml({ fundsSource: ['inversiones', 'herencia', 'prestamos'] });
    assert.match(admin, new RegExp(`${esc(BOX_ON)}Financial Investments`));
    assert.match(admin, new RegExp(`${esc(BOX_ON)}Inheritance or Trust Funds`));
    assert.match(admin, new RegExp(`${esc(BOX_ON)}Loans / Préstamos`));
    assert.match(admin, new RegExp(`${esc(BOX_OFF)}Personal Assets`));
  });

  it('"Otras formas de ingresos" (formato anterior) solo aparece si el trámite la tenía marcada', () => {
    assert.doesNotMatch(buildFondosPdfInnerHtml(sample), /Other forms of income/);
    assert.match(buildFondosPdfInnerHtml({ fundsSource: ['otras'] }), new RegExp(`${esc(BOX_ON)}Other forms of income`));
  });

  it('trámites antiguos o vacíos generan el PDF sin errores', () => {
    assert.doesNotThrow(() => buildFondosPdfInnerHtml({}));
    assert.doesNotThrow(() => buildFondosPdfInnerHtml({ operatingAddress: 'X', fiscalYear: '2024', fundsSource: 'no-array' }));
  });
});
