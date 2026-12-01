const User = require('../models/User');

const findByEmail = (email) => User.findOne({ correo: email.toLowerCase() });

const create = (datos) => new User(datos).save();

const findByResetTokenHash = (hash) => User.findOne({ resetTokenHash: hash });

const save = (usuario) => usuario.save();

module.exports = { findByEmail, create, findByResetTokenHash, save };
