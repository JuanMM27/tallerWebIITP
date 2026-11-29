const Product = require('../models/Product');

const findAll = () => Product.find({});

const findByIds = (ids) => Product.find({ _id: { $in: ids } });

const findById = (id) => Product.findById(id);

const findPage = (filtro, skip, limite, orden) =>
  Product.find(filtro).sort(orden).skip(skip).limit(limite).lean();

const count = (filtro) => Product.countDocuments(filtro);

const distinctClasificaciones = () => Product.distinct('clasificacion');

const create = (datos) => new Product(datos).save();

const update = (id, datos) =>
  Product.findByIdAndUpdate(id, datos, { new: true, runValidators: true });

const remove = (id) => Product.findByIdAndDelete(id);

const decrementStockAtomic = (id, cantidad) =>
  Product.findOneAndUpdate(
    { _id: id, stock: { $gte: cantidad } },
    { $inc: { stock: -cantidad } },
    { new: true }
  );

const incrementStock = (id, cantidad) =>
  Product.updateOne({ _id: id }, { $inc: { stock: cantidad } });

module.exports = { findAll, findByIds, findById, findPage, count, distinctClasificaciones, create, update, remove, decrementStockAtomic, incrementStock };
