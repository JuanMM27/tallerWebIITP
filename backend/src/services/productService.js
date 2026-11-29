const productRepository = require('../repositories/productRepository');

const DISPONIBILIDADES = ['todos', 'con_stock', 'sin_stock'];
const ORDENES = ['ninguno', 'precio_asc', 'precio_desc'];

const esIdValido = (id) => /^[a-f\d]{24}$/i.test(id);

const errorCon = (status, message, detalle) => {
  const error = new Error(message);
  error.status = status;
  if (detalle) error.detalle = detalle;
  return error;
};

const construirFiltro = ({ busqueda, clasificacion, disponibilidad }) => {
  const filtro = {};

  if (busqueda.trim()) {
    const texto = busqueda.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filtro.$or = [
      { nombre: { $regex: texto, $options: 'i' } },
      { descripcion: { $regex: texto, $options: 'i' } },
    ];
  }

  if (clasificacion && clasificacion !== 'Todos') {
    filtro.clasificacion = clasificacion;
  }

  if (disponibilidad === 'con_stock') {
    filtro.stock = { $gt: 0 };
  } else if (disponibilidad === 'sin_stock') {
    filtro.stock = 0;
  }

  return filtro;
};

const construirOrden = (orden) => {
  if (orden === 'precio_asc') return { precio: 1, _id: 1 };
  if (orden === 'precio_desc') return { precio: -1, _id: 1 };
  return { _id: 1 };
};

const listar = async (query) => {
  if (query.pagina === undefined && query.limite === undefined) {
    return productRepository.findAll();
  }

  const paginaSolicitada = Number(query.pagina ?? 1);
  const limite = Number(query.limite ?? 8);
  const {
    busqueda = '',
    clasificacion = '',
    disponibilidad = 'todos',
    orden = 'ninguno',
  } = query;

  if (
    !Number.isSafeInteger(paginaSolicitada) || paginaSolicitada < 1 ||
    !Number.isSafeInteger(limite) || limite < 1 || limite > 100 ||
    !Number.isSafeInteger((paginaSolicitada - 1) * limite) ||
    typeof busqueda !== 'string' || busqueda.length > 200 ||
    typeof clasificacion !== 'string' || clasificacion.length > 100 ||
    typeof disponibilidad !== 'string' || !DISPONIBILIDADES.includes(disponibilidad) ||
    typeof orden !== 'string' || !ORDENES.includes(orden)
  ) {
    throw errorCon(400, 'Parámetros de paginación o filtros inválidos.');
  }

  const filtro = construirFiltro({ busqueda, clasificacion, disponibilidad });

  const [total, clasificaciones] = await Promise.all([
    productRepository.count(filtro),
    productRepository.distinctClasificaciones(),
  ]);

  const pagina = Math.min(paginaSolicitada, Math.max(1, Math.ceil(total / limite)));
  const productos = await productRepository.findPage(
    filtro,
    (pagina - 1) * limite,
    limite,
    construirOrden(orden)
  );

  return { productos, total, pagina, limite, clasificaciones: clasificaciones.sort() };
};

const obtenerPorId = async (id) => {
  const producto = await productRepository.findById(id);
  if (!producto) {
    throw errorCon(404, 'Producto no encontrado');
  }
  return producto;
};

const crear = (datos, imagenPath) => {
  const { nombre, descripcion, clasificacion, precio, gramaje, stock } = datos;
  return productRepository.create({
    nombre,
    descripcion,
    clasificacion,
    precio,
    gramaje,
    stock,
    imagen: imagenPath,
  });
};

const actualizar = async (id, datos, imagenPath) => {
  const cambios = { ...datos };
  if (imagenPath) {
    cambios.imagen = imagenPath;
  }

  const producto = await productRepository.update(id, cambios);
  if (!producto) {
    throw errorCon(404, 'Producto no encontrado');
  }
  return producto;
};

const eliminar = async (id) => {
  const producto = await productRepository.remove(id);
  if (!producto) {
    throw errorCon(404, 'Producto no encontrado');
  }
  return producto;
};

const validarStock = async (items) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw errorCon(400, 'Debe enviar una lista de productos.');
  }

  const ok = [];
  const insuficiente = [];

  for (const item of items) {
    const { productId, cantidad } = item;

    if (!productId || typeof cantidad !== 'number' || cantidad <= 0) {
      throw errorCon(400, 'Cada ítem debe tener un productId y una cantidad mayor a 0.');
    }

    const producto = esIdValido(productId) ? await productRepository.findById(productId) : null;
    const stock = producto ? producto.stock : 0;
    const resultado = { productId, cantidad, stock };

    if (producto && producto.stock >= cantidad) {
      ok.push(resultado);
    } else {
      insuficiente.push(resultado);
    }
  }

  return { ok, insuficiente };
};

module.exports = { listar, obtenerPorId, crear, actualizar, eliminar, validarStock };