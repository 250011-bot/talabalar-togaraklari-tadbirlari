require("dotenv").config();
const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());
app.use("/api/clubs", require("./routes/clubs"));
app.get("/", (req, res) => {
  res.json({ message: "Talabalar to'garaklari API ishlayapti" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server ${PORT}-portda`));