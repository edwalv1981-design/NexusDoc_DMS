const nodemailer = require('nodemailer');

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const SENDER_EMAIL = process.env.SENDER_EMAIL || 'soporte@nexusdoc.it.com';

const isValidSmtpHost = process.env.SMTP_HOST && 
                        process.env.SMTP_HOST !== '127.0.0.1' && 
                        process.env.SMTP_HOST !== 'localhost';

const useNodemailer = isValidSmtpHost && process.env.SMTP_USER && process.env.SMTP_PASS;

let transporter;
if (useNodemailer) {
    const smtpPort = Number(process.env.SMTP_PORT) || 465;
    transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS ? process.env.SMTP_PASS.replace(/\s+/g, '') : undefined
        }
    });
}

const hasEmailConfig = () => {
    if (!RESEND_API_KEY && !useNodemailer) {
        console.error('❌ Ni RESEND_API_KEY ni SMTP válido configurado. No se puede enviar correo.');
        return false;
    }
    return true;
};

const sendHtmlEmail = async (toEmail, subject, html, textFallback) => {
    if (useNodemailer) {
        try {
            const sender = process.env.SENDER_EMAIL || process.env.SMTP_USER;
            await transporter.sendMail({
                from: `"NexusDoc DMS" <${sender}>`,
                to: toEmail,
                subject: subject,
                text: textFallback,
                html: html
            });
            console.log('✅ Correo enviado exitosamente con Nodemailer.');
            return true;
        } catch (error) {
            console.error('❌ Error en Nodemailer:', error.message);
            global.lastSmtpError = error.message;
            if (!RESEND_API_KEY) return false;
        }
    }
    
    if (RESEND_API_KEY) {
        return new Promise((resolve) => {
            const https = require('https');
            const crypto = require('crypto');
            const data = JSON.stringify({
                from: `NexusDoc DMS <${SENDER_EMAIL}>`,
                to: toEmail,
                reply_to: SENDER_EMAIL,
                subject: subject,
                text: textFallback,
                html: html,
                headers: {
                    'X-Entity-Ref-ID': crypto.randomUUID(),
                    'List-Unsubscribe': `<mailto:${SENDER_EMAIL}?subject=unsubscribe>`
                }
            });

            const options = {
                hostname: 'api.resend.com',
                port: 443,
                path: '/emails',
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${RESEND_API_KEY}`,
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(data)
                }
            };

            const req = https.request(options, (res) => {
                let responseBody = '';
                res.on('data', (chunk) => responseBody += chunk);
                res.on('end', () => {
                    if (res.statusCode >= 200 && res.statusCode < 300) {
                        console.log(`✅ Correo enviado a ${toEmail} con Resend. Res: ${responseBody}`);
                        global.lastSmtpResult = responseBody;
                        resolve(true);
                    } else {
                        console.error('❌ Error en API de Resend HTTP', res.statusCode, responseBody);
                        global.lastSmtpError = `Resend Error ${res.statusCode}: ${responseBody}`;
                        resolve(false);
                    }
                });
            });

            req.on('error', (error) => {
                console.error('❌ Error crítico de conexión con Resend:', error.message);
                global.lastSmtpError = error.message;
                resolve(false);
            });

            req.write(data);
            req.end();
        });
    }
    return false;
};

const sendSecurityCode = async (toEmail, code) => {
    if (!hasEmailConfig()) return false;

    if (process.env.NODE_ENV !== 'production') {
        console.log(`🔑 CÓDIGO DE EMERGENCIA: ${code}`);
    }
    console.log(`📡 Enviando código de seguridad a: ${toEmail.substring(0, 3)}***`);
    
    const html = `
        <!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Código de Verificación - NexusDoc DMS</title>
        </head>
        <body style="margin:0; padding:0; background-color:#f8fafc; font-family:'Helvetica Neue', Helvetica, Arial, sans-serif;">
            <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#f8fafc; padding: 40px 10px;">
                <tr>
                    <td align="center">
                        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 520px; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.05);">
                            <!-- Encabezado Corporativo -->
                            <tr>
                                <td style="background: linear-gradient(135deg, #0f172a 0%, #0f766e 100%); padding: 32px 24px; text-align: center; color: #ffffff;">
                                    <h1 style="margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; color: #ffffff;">NexusDoc DMS</h1>
                                    <p style="margin: 6px 0 0 0; font-size: 13px; color: #cbd5e1;">Sistema de Gestión Documental Empresarial</p>
                                </td>
                            </tr>
                            <!-- Contenido del Mensaje -->
                            <tr>
                                <td style="padding: 36px 32px; color: #1e293b;">
                                    <h2 style="margin: 0 0 12px 0; font-size: 18px; font-weight: 700; color: #0f172a;">Confirmación de Identidad</h2>
                                    <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.6; color: #475569;">
                                        Has solicitado un código de verificación para tu cuenta en NexusDoc DMS. Utiliza la siguiente clave temporal para completar tu acceso:
                                    </p>
                                    <!-- Caja de Código -->
                                    <div style="background-color: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 24px;">
                                        <span style="font-family: 'Courier New', Courier, monospace; font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #0f172a; display: block;">
                                            ${code}
                                        </span>
                                    </div>
                                    <p style="margin: 0 0 8px 0; font-size: 13px; color: #64748b; line-height: 1.5;">
                                        ⏱️ Este código es válido durante <strong>3 minutos</strong> por razones de seguridad.
                                    </p>
                                    <p style="margin: 0; font-size: 12.5px; color: #94a3b8; line-height: 1.5;">
                                        Si tú no solicitaste este código, puedes ignorar este correo de forma segura. Tu cuenta permanece protegida.
                                    </p>
                                </td>
                            </tr>
                            <!-- Pie de Página Transaccional -->
                            <tr>
                                <td style="background-color: #f8fafc; border-top: 1px solid #f1f5f9; padding: 20px 32px; text-align: center; font-size: 11.5px; color: #94a3b8; line-height: 1.5;">
                                    NexusDoc DMS &copy; 2026. Todos los derechos reservados.<br>
                                    Notificación de Seguridad Transaccional Automática.
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>
            </table>
        </body>
        </html>
    `;
    const text = `NexusDoc DMS - Confirmación de Identidad\n\nTu código de verificación es: ${code}\n\nEste código es válido durante 3 minutos. Si no solicitaste este código, ignora este mensaje.`;
    
    return await sendHtmlEmail(toEmail, 'Tu Código de Seguridad - NexusDoc DMS', html, text);
};

// Dirección pública del sistema para los enlaces de los correos.
// Se toma de la variable APP_URL de Railway; si no existe, se usa el sitio vigente.
const getLoginUrl = () => (process.env.APP_URL || 'https://www.nexusdoc.online').replace(/\/$/, '');

const sendTemporaryPassword = async (toEmail, tempPassword) => {
    if (!hasEmailConfig()) return false;
    const loginUrl = getLoginUrl();

    const html = `
        <!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Clave Temporal - NexusDoc DMS</title>
        </head>
        <body style="margin:0; padding:0; background-color:#f8fafc; font-family:'Helvetica Neue', Helvetica, Arial, sans-serif;">
            <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#f8fafc; padding: 40px 10px;">
                <tr>
                    <td align="center">
                        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 520px; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden;">
                            <tr>
                                <td style="background: linear-gradient(135deg, #0f172a 0%, #0f766e 100%); padding: 32px 24px; text-align: center; color: #ffffff;">
                                    <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #ffffff;">NexusDoc DMS</h1>
                                    <p style="margin: 6px 0 0 0; font-size: 13px; color: #cbd5e1;">Recuperación de Acceso a la Cuenta</p>
                                </td>
                            </tr>
                            <tr>
                                <td style="padding: 36px 32px; color: #1e293b;">
                                    <h2 style="margin: 0 0 12px 0; font-size: 18px; font-weight: 700; color: #0f172a;">Clave Temporal Generada</h2>
                                    <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.6; color: #475569;">
                                        Se ha generado una clave temporal para ingresar a tu cuenta de NexusDoc DMS:
                                    </p>
                                    <div style="background-color: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 24px;">
                                        <span style="font-family: 'Courier New', Courier, monospace; font-size: 28px; font-weight: 800; color: #0f172a; display: block;">
                                            ${tempPassword}
                                        </span>
                                    </div>
                                    <p style="margin: 0; font-size: 13px; color: #dc2626; font-weight: bold; line-height: 1.5;">
                                        ⚠️ Por razones de seguridad, te sugerimos actualizar tu contraseña inmediatamente después de iniciar sesión.
                                    </p>
                                    <div style="text-align: center; margin: 28px 0 4px 0;">
                                        <a href="${loginUrl}" target="_blank" style="display: inline-block; background-color: #0f766e; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-weight: 700; font-size: 14px;">
                                            Ingresar al Sistema
                                        </a>
                                    </div>
                                </td>
                            </tr>
                            <tr>
                                <td style="background-color: #f8fafc; border-top: 1px solid #f1f5f9; padding: 20px 32px; text-align: center; font-size: 11.5px; color: #94a3b8;">
                                    NexusDoc DMS &copy; 2026. Notificación de Seguridad Transaccional.
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>
            </table>
        </body>
        </html>
    `;
    const text = `NexusDoc DMS - Recuperación de Acceso\n\nSe ha generado una clave temporal: ${tempPassword}\n\nPor seguridad, actualiza tu contraseña al ingresar.\n\nAcceso: ${loginUrl}`;
    
    return await sendHtmlEmail(toEmail, 'Tu Nueva Clave de Acceso - NexusDoc DMS', html, text);
};

const sendAccountLockedNotice = async (toEmail) => {
    if (!hasEmailConfig()) return false;

    const html = `
        <!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Notificación de Cuenta - NexusDoc DMS</title>
        </head>
        <body style="margin:0; padding:0; background-color:#f8fafc; font-family:'Helvetica Neue', Helvetica, Arial, sans-serif;">
            <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#f8fafc; padding: 40px 10px;">
                <tr>
                    <td align="center">
                        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 520px; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden;">
                            <tr>
                                <td style="background: linear-gradient(135deg, #0f172a 0%, #b91c1c 100%); padding: 32px 24px; text-align: center; color: #ffffff;">
                                    <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #ffffff;">NexusDoc DMS</h1>
                                    <p style="margin: 6px 0 0 0; font-size: 13px; color: #fecaca;">Aviso de Estado de la Cuenta</p>
                                </td>
                            </tr>
                            <tr>
                                <td style="padding: 36px 32px; color: #1e293b;">
                                    <h2 style="margin: 0 0 12px 0; font-size: 18px; font-weight: 700; color: #b91c1c;">Cuenta Bloqueada por Caducidad</h2>
                                    <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.6; color: #475569;">
                                        Te informamos que el período de acceso para tu usuario ha expirado.
                                    </p>
                                    <p style="margin: 0; font-size: 13.5px; color: #0f172a; font-weight: 700;">
                                        Por favor comunícate con tu administrador para restablecer el acceso.
                                    </p>
                                </td>
                            </tr>
                            <tr>
                                <td style="background-color: #f8fafc; border-top: 1px solid #f1f5f9; padding: 20px 32px; text-align: center; font-size: 11.5px; color: #94a3b8;">
                                    NexusDoc DMS &copy; 2026. Sistema de Gestión Documental.
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>
            </table>
        </body>
        </html>
    `;
    const text = `NexusDoc DMS - Cuenta Bloqueada\n\nEl período de acceso para tu usuario ha expirado.\nPor favor comunícate con tu administrador.`;
    
    return await sendHtmlEmail(toEmail, 'Aviso de Estado de Cuenta - NexusDoc DMS', html, text);
};

const sendNewUserNotificationToAdmins = async (newUser, adminEmails = []) => {
    if (!hasEmailConfig() || !adminEmails || adminEmails.length === 0) return false;

    const name = newUser.name || 'Nuevo Usuario';
    const email = newUser.email || 'N/A';
    const idNumber = newUser.idNumber || 'No especificada';
    const uniqueCode = newUser.uniqueCode || 'N/A';
    const createdAtStr = new Date().toLocaleString('es-ES', { timeZone: 'America/Guayaquil' });

    const html = `
        <!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Nuevo Usuario Pendiente de Autorización - NexusDoc DMS</title>
        </head>
        <body style="margin:0; padding:0; background-color:#f8fafc; font-family:'Helvetica Neue', Helvetica, Arial, sans-serif;">
            <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#f8fafc; padding: 40px 10px;">
                <tr>
                    <td align="center">
                        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 540px; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.05);">
                            <tr>
                                <td style="background: linear-gradient(135deg, #0f172a 0%, #0d9488 100%); padding: 32px 24px; text-align: center; color: #ffffff;">
                                    <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #ffffff;">NexusDoc DMS</h1>
                                    <p style="margin: 6px 0 0 0; font-size: 13px; color: #ccfbf1;">Notificación de Registro de Usuario</p>
                                </td>
                            </tr>
                            <tr>
                                <td style="padding: 36px 32px; color: #1e293b;">
                                    <div style="display:inline-block; background:#fef3c7; color:#b45309; font-size:11px; font-weight:800; padding:4px 10px; border-radius:20px; text-transform:uppercase; margin-bottom:14px;">
                                        ⚠️ PENDIENTE DE AUTORIZACIÓN
                                    </div>
                                    <h2 style="margin: 0 0 12px 0; font-size: 18px; font-weight: 700; color: #0f172a;">Nuevo Usuario Registrado en el Sistema</h2>
                                    <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.6; color: #475569;">
                                        Se ha registrado una nueva cuenta de usuario en NexusDoc DMS que requiere su revisión y aprobación en el Panel de Administración:
                                    </p>
                                    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 24px;">
                                        <table width="100%" border="0" cellspacing="0" cellpadding="6" style="font-size: 13.5px; color: #334155;">
                                            <tr>
                                                <td width="35%" style="font-weight:700; color:#0f172a;">Nombre:</td>
                                                <td>${name}</td>
                                            </tr>
                                            <tr>
                                                <td style="font-weight:700; color:#0f172a;">Correo Electrónico:</td>
                                                <td><a href="mailto:${email}" style="color:#0d9488; text-decoration:none; font-weight:600;">${email}</a></td>
                                            </tr>
                                            <tr>
                                                <td style="font-weight:700; color:#0f172a;">Cédula / Pasaporte:</td>
                                                <td>${idNumber}</td>
                                            </tr>
                                            <tr>
                                                <td style="font-weight:700; color:#0f172a;">Código Único:</td>
                                                <td><span style="background:#e0f2fe; color:#0369a1; padding:2px 8px; border-radius:4px; font-family:monospace; font-weight:700;">${uniqueCode}</span></td>
                                            </tr>
                                            <tr>
                                                <td style="font-weight:700; color:#0f172a;">Fecha / Hora:</td>
                                                <td>${createdAtStr}</td>
                                            </tr>
                                        </table>
                                    </div>
                                    <p style="margin: 0; font-size: 13px; color: #475569; line-height: 1.5;">
                                        Por favor ingrese al <strong>Panel Administrador &rarr; Gestión de Usuarios</strong> para autorizar o administrar el acceso de este nuevo usuario.
                                    </p>
                                </td>
                            </tr>
                            <tr>
                                <td style="background-color: #f8fafc; border-top: 1px solid #f1f5f9; padding: 20px 32px; text-align: center; font-size: 11.5px; color: #94a3b8;">
                                    NexusDoc DMS &copy; 2026. Alertas Administrativas Transaccionales.
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>
            </table>
        </body>
        </html>
    `;
    const text = `NexusDoc DMS - Nuevo Usuario Registrado\n\nSe ha registrado el usuario ${name} (${email}, Cédula: ${idNumber}).\nCódigo Único: ${uniqueCode}\nFecha: ${createdAtStr}\n\nPor favor ingrese al Panel Administrador para autorizar su acceso.`;

    for (const adminEmail of adminEmails) {
        try {
            await sendHtmlEmail(adminEmail, `🔔 Nuevo Usuario Pendiente de Autorización: ${name}`, html, text);
        } catch (err) {
            console.error(`Error enviando notificación a admin ${adminEmail}:`, err.message);
        }
    }
    return true;
};

const sendAccountAuthorizedNotice = async (user) => {
    if (!hasEmailConfig() || !user || !user.email) return false;

    const toEmail = user.email;
    const name = user.name || 'Usuario';
    const uniqueCode = user.uniqueCode || 'N/A';
    const loginUrl = getLoginUrl();

    const html = `
        <!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Cuenta Autorizada - NexusDoc DMS</title>
        </head>
        <body style="margin:0; padding:0; background-color:#f8fafc; font-family:'Helvetica Neue', Helvetica, Arial, sans-serif;">
            <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#f8fafc; padding: 40px 10px;">
                <tr>
                    <td align="center">
                        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 540px; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.05);">
                            <tr>
                                <td style="background: linear-gradient(135deg, #0f172a 0%, #0f766e 100%); padding: 32px 24px; text-align: center; color: #ffffff;">
                                    <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #ffffff;">NexusDoc DMS</h1>
                                    <p style="margin: 6px 0 0 0; font-size: 13px; color: #ccfbf1;">Confirmación de Autorización de Cuenta</p>
                                </td>
                            </tr>
                            <tr>
                                <td style="padding: 36px 32px; color: #1e293b;">
                                    <div style="display:inline-block; background:#dcfce7; color:#15803d; font-size:11px; font-weight:800; padding:4px 10px; border-radius:20px; text-transform:uppercase; margin-bottom:14px;">
                                        ✅ CUENTA AUTORIZADA
                                    </div>
                                    <h2 style="margin: 0 0 12px 0; font-size: 18px; font-weight: 700; color: #0f172a;">¡Tu Cuenta ha sido Autorizada!</h2>
                                    <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.6; color: #475569;">
                                        Estimado(a) <strong>${name}</strong>,
                                    </p>
                                    <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.6; color: #475569;">
                                        Nos complace informarte que tu cuenta ha sido revisada y <strong>autorizada por el Administrador Maestro</strong>. Ya puedes ingresar al sistema y continuar con la creación y gestión de tus trámites.
                                    </p>
                                    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px; margin-bottom: 24px;">
                                        <p style="margin: 0 0 6px 0; font-size: 12px; font-weight: 800; color: #64748b; text-transform: uppercase;">Detalles de tu Cuenta:</p>
                                        <p style="margin: 4px 0; font-size: 13.5px; color: #0f172a;"><strong>Correo:</strong> ${toEmail}</p>
                                        <p style="margin: 4px 0; font-size: 13.5px; color: #0f172a;"><strong>Código Único:</strong> <span style="background:#e0f2fe; color:#0369a1; padding:2px 8px; border-radius:4px; font-family:monospace; font-weight:700;">${uniqueCode}</span></p>
                                    </div>
                                    <div style="text-align: center; margin: 28px 0 16px 0;">
                                        <a href="${loginUrl}" target="_blank" style="display: inline-block; background-color: #0f766e; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-weight: 700; font-size: 14px; box-shadow: 0 4px 12px rgba(15, 118, 110, 0.25);">
                                            Ingresar al Sistema
                                        </a>
                                    </div>
                                </td>
                            </tr>
                            <tr>
                                <td style="background-color: #f8fafc; border-top: 1px solid #f1f5f9; padding: 20px 32px; text-align: center; font-size: 11.5px; color: #94a3b8;">
                                    NexusDoc DMS &copy; 2026. Sistema de Gestión Documental de Alta Precisión.
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>
            </table>
        </body>
        </html>
    `;
    const text = `NexusDoc DMS - Cuenta Autorizada\n\nEstimado(a) ${name},\n\nTu cuenta (${toEmail}) ha sido autorizada por el Administrador.\nCódigo Único: ${uniqueCode}\n\nYa puedes ingresar al sistema para continuar con la creación y gestión de tus trámites.\n\nAcceso: ${loginUrl}`;

    try {
        await sendHtmlEmail(toEmail, `✅ ¡Tu Cuenta ha sido Autorizada! - NexusDoc DMS`, html, text);
        console.log(`✅ Notificación de autorización enviada exitosamente a ${toEmail}`);
        return true;
    } catch (err) {
        console.error(`❌ Error enviando notificación de autorización a ${toEmail}:`, err.message);
        return false;
    }
};

module.exports = {
    sendHtmlEmail,
    sendSecurityCode,
    sendTemporaryPassword,
    sendAccountLockedNotice,
    sendNewUserNotificationToAdmins,
    sendAccountAuthorizedNotice
};
