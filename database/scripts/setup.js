// Kolleksiyalarni yaratadi, validatorlarni o'rnatadi va indekslarni moslaydi.
// Necha marta ishga tushirsa ham xavfsiz: ma'lumotlarga tegmaydi.
const validators = require("../validators");

const NAMESPACE_EXISTS = 48;

async function setupDatabase(connection, models, log = () => {}) {
  const db = connection.db;

  // Mongoose kolleksiyalarni o'zi ham yaratadi: u tugashini kutamiz, aks holda to'qnashadi
  await Promise.all(Object.values(models).map((m) => m.init()));

  const existing = new Set(
    (await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name)
  );

  for (const [name, schema] of Object.entries(validators)) {
    const options = {
      validator: { $jsonSchema: schema },
      validationLevel: "strict",
      validationAction: "error",
    };
    let created = false;
    if (!existing.has(name)) {
      try {
        await db.createCollection(name, options);
        created = true;
      } catch (err) {
        if (err.code !== NAMESPACE_EXISTS) throw err;
      }
    }
    if (!created) await db.command({ collMod: name, ...options });
    log(`  ✓ ${name}: ${created ? "kolleksiya yaratildi" : "validator o'rnatildi"}`);
  }

  for (const model of Object.values(models)) {
    const dropped = await model.syncIndexes();
    const names = (await model.collection.indexes()).map((i) => i.name);
    log(
      `  ✓ ${model.collection.collectionName}: ${names.length} ta indeks` +
        (dropped.length ? ` (eskisi o'chirildi: ${dropped.join(", ")})` : "")
    );
  }
}

module.exports = { setupDatabase };

if (require.main === module) {
  const { connect, runScript } = require("../db");
  runScript(async () => {
    const { mongoose, models, uri } = await connect();
    console.log(`🔌 Ulandi: ${uri}\n🛠  Bazani sozlash:`);
    await setupDatabase(mongoose.connection, models, console.log);
    console.log("✅ Tayyor.");
  });
}
