const Product = require('../models/Product');

const findByIds = (ids) => Product.find({ _id: { $in: ids } });

const findById = (id) => Product.findById(id);

const decrementStockAtomic = (id, cantidad) =>
  Product.findOneAndUpdate(
    { _id: id, stock: { $gte: cantidad } },
    { $inc: { stock: -cantidad } },
    { new: true }
  );

const incrementStock = (id, cantidad) =>
  Product.updateOne({ _id: id }, { $inc: { stock: cantidad } });

module.exports = { findByIds, findById, decrementStockAtomic, incrementStock };
