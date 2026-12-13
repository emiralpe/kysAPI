/**
 * JSON serilestirme eklentisi.
 * _id alanini id'ye cevirir, __v ve private: true alanlari gizler.
 */
const toJSON = (schema) => {
  const existingTransform = schema.options.toJSON?.transform;

  schema.set('toJSON', {
    virtuals: true,
    versionKey: false,
    transform(doc, ret, options) {
      if (ret._id !== undefined) {
        ret.id = ret._id.toString ? ret._id.toString() : ret._id;
        delete ret._id;
      }
      delete ret.__v;
      delete ret.password;

      Object.keys(schema.paths).forEach((path) => {
        if (schema.paths[path].options?.private) {
          delete ret[path];
        }
      });

      if (typeof existingTransform === 'function') {
        return existingTransform(doc, ret, options);
      }

      return ret;
    },
  });
};

module.exports = toJSON;
