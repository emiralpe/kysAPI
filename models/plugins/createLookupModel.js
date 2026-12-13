const mongoose = require('mongoose');
const softDelete = require('./softDelete');
const toJSON = require('./toJSON');

/**
 * Tekil name alanina sahip konfigürasyon (lookup) modelleri icin ortak fabrika.
 */
const createLookupModel = (modelName, requiredMessage) => {
  const schema = new mongoose.Schema(
    {
      name: {
        type: String,
        required: [true, requiredMessage],
        unique: true,
        trim: true,
      },
    },
    {
      timestamps: true,
    }
  );

  schema.plugin(softDelete);
  schema.plugin(toJSON);

  return mongoose.model(modelName, schema);
};

module.exports = createLookupModel;
