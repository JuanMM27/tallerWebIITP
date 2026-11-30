const productService = require('../services/productService');

const getProducts = async (req, res) => {
  try {
    const resultado = await productService.listar(req.query);
    res.status(200).json(resultado);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ message: e.message });
    }
    res.status(500).json({ message: 'Error en la carga de los productos', error: e.message });
  }
};

const createProduct = async (req, res) => {
  try {
    const imagenPath = req.file ? `/uploads/${req.file.filename}` : '';
    const producto = await productService.crear(req.body, imagenPath);
    res.status(201).json(producto);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ message: e.message });
    }
    res.status(400).json({ message: 'Error en la creación del producto', error: e.message });
  }
};

const updateProduct = async (req, res) => {
  try {
    const imagenPath = req.file ? `/uploads/${req.file.filename}` : undefined;
    const updatedProduct = await productService.actualizar(req.params.id, req.body, imagenPath);
    res.status(200).json({ message: 'Producto actualizado con éxito', updatedProduct });
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ message: e.message });
    }
    res.status(400).json({ message: 'Error al actualizar el producto', error: e.message });
  }
};

const getProductById = async (req, res) => {
  try {
    const producto = await productService.obtenerPorId(req.params.id);
    res.status(200).json(producto);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ message: e.message });
    }
    res.status(500).json({ message: 'Error al obtener el producto', error: e.message });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const deletedProduct = await productService.eliminar(req.params.id);
    res.status(200).json({ message: 'Producto eliminado con éxito', deletedProduct });
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ message: e.message });
    }
    res.status(500).json({ message: 'Error al eliminar el producto', error: e.message });
  }
};

const validateStock = async (req, res) => {
  try {
    const resultado = await productService.validarStock(req.body);
    res.status(200).json(resultado);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ message: e.message });
    }
    res.status(500).json({ message: 'Error al validar el stock', error: e.message });
  }
};

module.exports = { getProducts, createProduct, updateProduct, getProductById, deleteProduct, validateStock };