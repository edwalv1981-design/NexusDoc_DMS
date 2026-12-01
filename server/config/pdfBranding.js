'use strict';

/**
 * Logo en los PDF de los formularios (KYC Individual, KYC Entities, Origen de Fondos,
 * Corporación y Fundaciones).
 *
 * RETIRADO por pedido de gerencia (2026-12-01, autorizado por Ed). El archivo del logo se
 * conserva en templates/logo_empresa.png. Para volver a mostrarlo sin tocar código:
 * configurar la variable PDF_SHOW_LOGO=true en Railway y reiniciar.
 * El espacio del logo se mantiene en blanco: textos, tablas y saltos de página no cambian.
 */
function showPdfLogo() {
  return String(process.env.PDF_SHOW_LOGO || '').trim().toLowerCase() === 'true';
}

module.exports = { showPdfLogo };
