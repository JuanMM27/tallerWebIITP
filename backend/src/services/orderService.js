const orderRepository = require('../repositories/orderRepository');
const productRepository = require('../repositories/productRepository');

const esIdValido = (id) => typeof id === 'string' && /^[a-f\d]{24}$/i.test(id);

const errorCon = (status, message, detalle) => {
  const error = new Error(message);
  error.status = status;
  if (detalle) error.detalle = detalle;
  return error;
};

const crearPedido = async (userId, items) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw errorCon(400, 'El carrito está vacío.');
  }

  for (const item of items) {
    if (!esIdValido(item.productId) || !Number.isInteger(item.cantidad) || item.cantidad < 1) {
      throw errorCon(400, 'Datos del pedido inválidos.');
    }
  }

  const cantidadPorId = new Map();
  for (const item of items) {
    cantidadPorId.set(item.productId, (cantidadPorId.get(item.productId) || 0) + item.cantidad);
  }

  const productosDB = await productRepository.findByIds([...cantidadPorId.keys()]);
  const productoPorId = new Map(productosDB.map((p) => [p._id.toString(), p]));

  const faltantes = [];
  for (const [productId, cantidad] of cantidadPorId) {
    const producto = productoPorId.get(productId);
    if (!producto || producto.stock < cantidad) {
      faltantes.push({ productId, cantidad, stock: producto ? producto.stock : 0 });
    }
  }

  if (faltantes.length > 0) {
    throw errorCon(400, 'Stock insuficiente para algunos productos.', faltantes);
  }

  const descontados = [];
  for (const [productId, cantidad] of cantidadPorId) {
    const actualizado = await productRepository.decrementStockAtomic(productId, cantidad);

    if (!actualizado) {
      await Promise.all(descontados.map((d) => productRepository.incrementStock(d.productId, d.cantidad)));
      const actual = await productRepository.findById(productId);
      throw errorCon(400, 'Stock insuficiente para algunos productos.', [
        { productId, cantidad, stock: actual ? actual.stock : 0 },
      ]);
    }

    descontados.push({ productId, cantidad });
  }

  const itemsPedido = [...cantidadPorId].map(([productId, cantidad]) => {
    const producto = productoPorId.get(productId);
    return { productId, nombre: producto.nombre, cantidad, precioUnitario: producto.precio };
  });
  const total = itemsPedido.reduce((suma, item) => suma + item.precioUnitario * item.cantidad, 0);

  try {
    return await orderRepository.create({ userId, productos: itemsPedido, total, estado: 'Pago' });
  } catch (errorGuardado) {
    await Promise.all(descontados.map((d) => productRepository.incrementStock(d.productId, d.cantidad)));
    throw errorGuardado;
  }
};

const obtenerPedidos = async (userId, usuarioSolicitante) => {
  if (!esIdValido(userId)) {
    throw errorCon(400, 'Id de usuario inválido.');
  }

  if (usuarioSolicitante.id !== userId && usuarioSolicitante.rol !== 'admin') {
    throw errorCon(403, 'No podés ver los pedidos de otro usuario.');
  }

  return orderRepository.findByUser(userId);
};

module.exports = { crearPedido, obtenerPedidos };
