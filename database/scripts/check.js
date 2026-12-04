// Bazaning sog'lig'ini tekshiradi:
//   - har bir kolleksiyada validator o'rnatilganmi
//   - indekslar sxemaga mosmi
//   - validatorga to'g'ri kelmaydigan eski hujjatlar bormi
//   - "yetim" havolalar bormi (masalan, o'chirilgan to'garakning tadbiri)
const validators = require("../validators");
const { BCRYPT_HASH_REGEX } = require("../models/constants");

// from kolleksiyasidagi field havolasi to kolleksiyada yo'q bo'lgan hujjatlar soni
async function countBroken(model, field, to, extraMatch = {}) {
  const [row] = await model.aggregate([
    { $match: { [field]: { $exists: true, $ne: null }, ...extraMatch } },
    { $lookup: { from: to, localField: field, foreignField: "_id", as: "_ref" } },
    { $match: { _ref: { $size: 0 } } },
    { $count: "n" },
  ]);
  return row ? row.n : 0;
}

async function checkDatabase(connection, models) {
  const db = connection.db;
  const { User, Club, Event, Announcement, Membership, Registration } = models;
  const issues = [];
  const add = (n, text) => n > 0 && issues.push(`${text}: ${n} ta`);

  const infos = await db.listCollections().toArray();
  const byName = Object.fromEntries(infos.map((c) => [c.name, c]));

  for (const [name, schema] of Object.entries(validators)) {
    const info = byName[name];
    if (!info) {
      issues.push(`"${name}" kolleksiyasi yo'q (npm run setup)`);
      continue;
    }
    if (!info.options || !info.options.validator) {
      issues.push(`"${name}" kolleksiyasida validator o'rnatilmagan (npm run setup)`);
    }
    add(
      await db.collection(name).countDocuments({ $nor: [{ $jsonSchema: schema }] }),
      `"${name}": qoidalarga to'g'ri kelmaydigan hujjatlar`
    );
  }

  for (const model of Object.values(models)) {
    if (!byName[model.collection.collectionName]) continue;
    const { toCreate, toDrop } = await model.diffIndexes();
    if (toCreate.length || toDrop.length) {
      issues.push(`"${model.collection.collectionName}" indekslari sxemaga mos emas (npm run setup)`);
    }
  }

  add(await countBroken(Event, "club", "clubs"), "Mavjud bo'lmagan to'garakka bog'langan tadbirlar");
  add(await countBroken(Announcement, "club", "clubs"), "Mavjud bo'lmagan to'garakka bog'langan e'lonlar");
  add(await countBroken(Membership, "club", "clubs"), "Mavjud bo'lmagan to'garakdagi a'zoliklar");
  add(await countBroken(Membership, "user", "users"), "Mavjud bo'lmagan foydalanuvchi a'zoliklari");
  add(await countBroken(Registration, "event", "events"), "Mavjud bo'lmagan tadbirga yozilishlar");
  add(await countBroken(Registration, "user", "users"), "Mavjud bo'lmagan foydalanuvchi yozilishlari");
  add(await countBroken(Club, "leader", "users"), "Rahbari o'chirilgan to'garaklar");

  const leaderIds = await Club.distinct("leader", { leader: { $ne: null } });
  add(
    await User.countDocuments({ _id: { $in: leaderIds }, role: { $ne: "rahbar" } }),
    "To'garakka rahbar qilib qo'yilgan, lekin roli 'rahbar' bo'lmagan foydalanuvchilar"
  );
  add(
    await User.countDocuments({ password: { $not: BCRYPT_HASH_REGEX } }),
    "Paroli hash qilinmagan foydalanuvchilar"
  );

  const counts = {};
  for (const model of Object.values(models)) {
    counts[model.collection.collectionName] = await model.countDocuments();
  }
  return { issues, counts };
}

module.exports = { checkDatabase };

if (require.main === module) {
  const { connect, runScript } = require("../db");
  runScript(async () => {
    const { mongoose, models, uri } = await connect();
    console.log(`🔌 Ulandi: ${uri}\n📊 Hujjatlar soni:`);
    const { issues, counts } = await checkDatabase(mongoose.connection, models);
    for (const [name, n] of Object.entries(counts)) console.log(`   ${name.padEnd(14)} ${n}`);

    if (issues.length === 0) {
      console.log("✅ Muammo topilmadi: baza toza va izchil.");
      return 0;
    }
    console.log(`❌ ${issues.length} ta muammo topildi:`);
    issues.forEach((i) => console.log(`   • ${i}`));
    return 1;
  });
}
