const Order = require('../models/Order');

const create = (pedido) => new Order(pedido).save();

const findByUser = (userId) => Order.find({ userId }).sort({ fechaCreacion: -1 });

module.exports = { create, findByUser };
