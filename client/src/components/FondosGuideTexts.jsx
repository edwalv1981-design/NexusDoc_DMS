/**
 * Textos guía del formato "2026 Source of Funds & Accounting Records (Esp-Eng)".
 * Mismo texto que el PDF original, mostrado en el idioma del usuario. Lo usan la pantalla del
 * cliente (ClientDashboard) y la del administrador (FondosForm), para que nunca difieran.
 * Solo texto de lectura: no cambia campos ni datos.
 */
import React from 'react';

export const FONDOS_GUIDE = Object.freeze({
  es: {
    sec1Title: '1. Origen de los Fondos y estado',
    sec1Text: 'El origen del dinero utilizado para la formación de esta Compañía // Fundación proviene de:',
    specify: 'Favor especificar:',
    sec2Title: '2. Custodia de los Registros Contables',
    law52:
      'De acuerdo a la Ley 52 del 27 de octubre de 2016 “Que establece la obligación de mantener registros contables para determindas personas jurídicas y dicta otras disposiciones,” la persona encargada de la custodia de los registros contables y documentación de respaldo de la Compañía es:',
    custodyAddressIntro:
      'Que dichos registros contables y documentos de respaldo se mantienen bajo custodia en la siguiente dirección:',
    declaration:
      'Yo/ Nosotros declaro/declaramos que el origen de los fondos y bienes vinculados a los servicios prestados por La firma y sus afiliados derivan de fuentes legítimas y sin origen criminal. También confirmo/confirmamos que la información antes proporcionada es veraz, y que ustedes están autorizados a aportar cualquier información por propósitos de debida diligencia a las entidades reguladoras de ser requerida por ellos. Nosotros también acordamos notificarles respecto a cualquier cambio en la información antes proporcionada.',
  },
  en: {
    sec1Title: '1. Source of Funds and status',
    sec1Text: 'The origin of the money used for the formation of this Company // Foundation comes from:',
    specify: 'Please specify:',
    sec2Title: '2. Accounting records Custody Information',
    law52:
      'According to Law 52 of October 27, 2016 "Which establishes the obligation to maintain accounting records for certain legal persons and dictates other provisions," the person responsible for the custody of accounting records and supporting documentation of the Company is:',
    custodyAddressIntro:
      'That such accounting records and supporting documents are maintained in custody at the following address:',
    declaration:
      'I/We declare that the origin of funds and goods linked to the services provided by the firm and its associates derive from legitimate sources and without criminal origin. I/We also confirm that the information provided above is true, and that you are authorized to provide any information for due diligence purposes to regulatory entities if required by them. We also agree to notify you regarding any changes in the information previously provided.',
  },
});

export const fondosGuide = (lang) => FONDOS_GUIDE[lang === 'en' ? 'en' : 'es'];

const boxStyle = {
  background: '#f8fafc',
  border: '1px solid #cbd5e1',
  borderRadius: 8,
  padding: '12px 14px',
  color: '#0f172a',
};

/** Recuadro de lectura: título opcional y texto del formato con letra clara. */
export function FondosGuideBox({ title, text, bold = false, italic = false, style }) {
  return (
    <div style={{ ...boxStyle, ...style }}>
      {title ? <div style={{ fontSize: 15, fontWeight: 700, marginBottom: text ? 6 : 0 }}>{title}</div> : null}
      {text ? (
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: '#0f172a', textAlign: 'justify', fontWeight: bold ? 700 : 400, fontStyle: italic ? 'italic' : 'normal' }}>
          {text}
        </p>
      ) : null}
    </div>
  );
}
