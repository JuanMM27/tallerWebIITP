const authService = require('../services/authService');

const register = async (req, res) => {
  try {
    const usuario = await authService.registrar(req.body);
    res.status(201).json({ message: 'Usuario registrado exitosamente.', usuario });
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ message: e.message });
    }
    res.status(400).json({ message: 'Error en el registro', error: e.message });
  }
};

const login = async (req, res) => {
  try {
    const { correo, password } = req.body || {};
    const { token, usuario } = await authService.login(correo, password);
    res.status(200).json({ message: 'Inicio de sesion exitoso.', token, usuario });
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ message: e.message });
    }
    res.status(500).json({ message: 'Error en el login', error: e.message });
  }
};

const solicitarRecuperacion = async (req, res) => {
  try {
    const { correo } = req.body || {};
    const message = await authService.solicitarRecuperacion(correo);
    res.status(200).json({ message });
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ message: e.message });
    }
    res.status(500).json({ message: 'Error al solicitar la recuperación', error: e.message });
  }
};

const restablecerPassword = async (req, res) => {
  try {
    const { token, password } = req.body || {};
    await authService.restablecerPassword(token, password);
    res.status(200).json({ message: 'Tu contraseña se actualizó. Ya podés iniciar sesión.' });
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ message: e.message });
    }
    res.status(500).json({ message: 'Error al restablecer la contraseña', error: e.message });
  }
};

module.exports = { register, login, solicitarRecuperacion, restablecerPassword };
