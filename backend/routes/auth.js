const router = require("express").Router();
const c = require("../controllers/authController");
const { protect } = require("../middleware/auth");
const { authLimiter } = require("../middleware/rateLimit");

router.post("/register", authLimiter, c.register); // ro'yxatdan o'tish
router.post("/login", authLimiter, c.login); // kirish
router.get("/me", protect, c.me); // joriy foydalanuvchi
router.patch("/me", protect, c.updateMe); // ismni o'zgartirish
router.patch("/password", protect, authLimiter, c.changePassword); // parolni o'zgartirish

module.exports = router;
