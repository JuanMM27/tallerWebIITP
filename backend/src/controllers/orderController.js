const orderService = require('../services/orderService');

const createOrder = async (req, res) => {
  try {
    const pedido = await orderService.crearPedido(req.usuario.id, req.body?.productos);
    res.status(201).json(pedido);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({
        message: e.message,
        ...(e.detalle ? { insuficiente: e.detalle } : {}),
      });
    }
    res.status(500).json({ message: 'Error al crear el pedido', error: e.message });
  }
};

const getOrdersByUser = async (req, res) => {
  try {
    const pedidos = await orderService.obtenerPedidos(req.params.userId, req.usuario);
    res.status(200).json(pedidos);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ message: e.message });
    }
    res.status(500).json({ message: 'Error al obtener los pedidos', error: e.message });
  }
};

module.exports = { createOrder, getOrdersByUser };
