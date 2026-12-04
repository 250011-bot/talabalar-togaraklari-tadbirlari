// Barcha modellarni ro'yxatdan o'tkazadi.
//
// Backend'da ishlatish (backend o'zining mongoose'ini beradi, shunda ulanish bitta bo'ladi):
//   const mongoose = require("mongoose");
//   const { User, Club, Event, Announcement, Membership, Registration } =
//     require("../database/models")(mongoose);

const definitions = {
  User: require("./user"),
  Club: require("./club"),
  Event: require("./event"),
  Announcement: require("./announcement"),
  Membership: require("./membership"),
  Registration: require("./registration"),
};

const registered = new WeakMap();

module.exports = function registerModels(mongoose) {
  if (registered.has(mongoose)) return registered.get(mongoose);

  for (const name of Object.keys(definitions)) {
    if (mongoose.models[name]) {
      throw new Error(
        `"${name}" modeli boshqa joyda allaqachon e'lon qilingan. ` +
          "Ikki xil model chalkashlik keltiradi: eski modelni (masalan backend/models) ishlatmang."
      );
    }
  }

  const models = {};
  for (const [name, define] of Object.entries(definitions)) {
    models[name] = define(mongoose);
  }
  registered.set(mongoose, models);
  return models;
};

module.exports.constants = require("./constants");
