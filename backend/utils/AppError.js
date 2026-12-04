// Kutilgan xatolar uchun: status kodi va foydalanuvchiga ko'rsatiladigan xabar
class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

module.exports = AppError;
