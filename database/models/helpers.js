// Modellar uchun umumiy yordamchilar

// JSON javobda parol va __v hech qachon chiqmaydi
function cleanJson(doc, ret) {
  delete ret.password;
  delete ret.__v;
  return ret;
}

const baseOptions = (collection) => ({
  collection,
  timestamps: true,
  toJSON: { transform: cleanJson },
  toObject: { transform: cleanJson },
});

// Havola qilingan hujjat bazada borligini tekshiradi (bo'sh qiymat — ruxsat)
function mustExist(mongoose, modelName, message, extraFilter = {}) {
  return {
    validator: async (id) => {
      if (id == null) return true;
      return Boolean(await mongoose.model(modelName).exists({ _id: id, ...extraFilter }));
    },
    message,
  };
}

// Hujjat qaysi usulda o'chirilmasin (findByIdAndDelete, deleteOne, deleteMany,
// doc.deleteOne()), unga bog'liq ma'lumotlar ham tozalanadi.
function onDelete(schema, handler) {
  schema.post("findOneAndDelete", async function (doc) {
    if (doc) await handler([doc._id]);
  });

  schema.pre(["deleteOne", "deleteMany"], { document: false, query: true }, async function () {
    this._cascadeCandidates = await this.model.distinct("_id", this.getFilter());
  });

  schema.post(["deleteOne", "deleteMany"], { document: false, query: true }, async function () {
    const candidates = this._cascadeCandidates || [];
    if (!candidates.length) return;
    const left = await this.model.distinct("_id", { _id: { $in: candidates } });
    const leftSet = new Set(left.map(String));
    await handler(candidates.filter((id) => !leftSet.has(String(id))));
  });

  schema.post("deleteOne", { document: true, query: false }, async function () {
    await handler([this._id]);
  });
}

module.exports = { baseOptions, mustExist, onDelete };
