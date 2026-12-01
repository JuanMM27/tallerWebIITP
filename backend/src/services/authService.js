const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/userRepository');
const { enviarMail } = require('../config/mailer');

const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
const MENSAJE_PASSWORD_INVALIDA = 'La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula, un número y un símbolo.';
const MINUTOS_VALIDEZ_RESET = 15;

const errorCon = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const hashearToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const datosPublicos = (usuario) => ({
  id: usuario._id,
  correo: usuario.correo,
  nombre: usuario.nombre,
  apellido: usuario.apellido,
  direccion: usuario.direccion,
  rol: usuario.rol,
});

const registrar = async ({ correo, password, nombre, apellido, direccion } = {}) => {
  if (!correo || !password || !nombre || !apellido || !direccion) {
    throw errorCon(400, 'Todos los campos son obligatorios.');
  }

  if (!passwordRegex.test(password)) {
    throw errorCon(400, MENSAJE_PASSWORD_INVALIDA);
  }

  const existeCorreo = await userRepository.findByEmail(correo);
  if (existeCorreo) {
    throw errorCon(400, 'Ya existe un usuario registrado con ese email.');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const usuarioGuardado = await userRepository.create({
    correo,
    password: passwordHash,
    nombre,
    apellido,
    direccion,
  });

  return datosPublicos(usuarioGuardado);
};

const login = async (correo, password) => {
  if (!correo || !password) {
    throw errorCon(400, 'Debe ingresar ambos campos para iniciar sesión.');
  }

  const usuario = await userRepository.findByEmail(correo);
  const passwordOk = usuario && await bcrypt.compare(password, usuario.password);

  if (!passwordOk) {
    throw errorCon(401, 'Email o contraseña incorrectos.');
  }

  const token = jwt.sign(
    { id: usuario._id, rol: usuario.rol },
    process.env.JWT_SECRET,
    { expiresIn: '2h' }
  );

  return { token, usuario: datosPublicos(usuario) };
};

const enviarEnlaceRecuperacion = async (usuario, enlace) => {
  try {
    await enviarMail({
      para: usuario.correo,
      asunto: 'Restablecé tu contraseña',
      texto: `Hola ${usuario.nombre}:\n\nRecibimos un pedido para restablecer tu contraseña. Entrá a este enlace para elegir una nueva:\n${enlace}\n\nEl enlace vence en ${MINUTOS_VALIDEZ_RESET} minutos. Si no lo pediste, ignorá este mail.`,
      html: `
        <p>Hola ${usuario.nombre}:</p>
        <p>Recibimos un pedido para restablecer tu contraseña. Hacé clic en el botón para elegir una nueva:</p>
        <p><a href="${enlace}" style="display:inline-block;padding:12px 24px;background:#6f4e37;color:#fff;text-decoration:none;border-radius:4px;">Restablecer contraseña</a></p>
        <p>O copiá este enlace en el navegador:<br>${enlace}</p>
        <p>El enlace vence en ${MINUTOS_VALIDEZ_RESET} minutos. Si no lo pediste, ignorá este mail.</p>
      `,
    });
  } catch (errorMail) {
    console.error(`[Mail] No se pudo enviar el mail: ${errorMail.message}`);
    console.log(`[Recuperación de contraseña] Enlace para ${usuario.correo}: ${enlace}`);
  }
};

const solicitarRecuperacion = async (correo) => {
  if (!correo) {
    throw errorCon(400, 'Ingresá tu email.');
  }

  const usuario = await userRepository.findByEmail(correo);

  if (usuario) {
    const token = crypto.randomBytes(32).toString('hex');
    usuario.resetTokenHash = hashearToken(token);
    usuario.resetTokenExpira = new Date(Date.now() + MINUTOS_VALIDEZ_RESET * 60 * 1000);
    await userRepository.save(usuario);

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:4200';
    await enviarEnlaceRecuperacion(usuario, `${frontendUrl}/restablecer-password?token=${token}`);
  }

  return `Si existe una cuenta con ese email, te enviamos un enlace para restablecer la contraseña. El enlace vence en ${MINUTOS_VALIDEZ_RESET} minutos.`;
};

const restablecerPassword = async (token, password) => {
  if (!token || !password) {
    throw errorCon(400, 'Faltan datos para restablecer la contraseña.');
  }

  if (!passwordRegex.test(password)) {
    throw errorCon(400, MENSAJE_PASSWORD_INVALIDA);
  }

  const usuario = await userRepository.findByResetTokenHash(hashearToken(token));
  const enlaceVigente = usuario && usuario.resetTokenExpira && usuario.resetTokenExpira > new Date();

  if (!enlaceVigente) {
    throw errorCon(400, 'El enlace no es válido o ya venció. Pedí uno nuevo.');
  }

  usuario.password = await bcrypt.hash(password, 10);
  usuario.resetTokenHash = undefined;
  usuario.resetTokenExpira = undefined;
  await userRepository.save(usuario);
};

module.exports = { registrar, login, solicitarRecuperacion, restablecerPassword };
