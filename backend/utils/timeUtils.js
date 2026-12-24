const config = require("../config/appConfig");

function getISTTime(date = new Date()) {
  const utcMs = date.getTime() + date.getTimezoneOffset() * 60000;
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  return new Date(utcMs + istOffsetMs);
}

function isWithinTimeWindowIST(windowCfg, date = new Date()) {
  const ist = getISTTime(date);
  const currentMinutes = ist.getHours() * 60 + ist.getMinutes();
  const startMinutes = windowCfg.startHour * 60 + windowCfg.startMinute;
  const endMinutes = windowCfg.endHour * 60 + windowCfg.endMinute;
  return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
}

function isWithinPaymentWindowIST(date = new Date()) {
  return isWithinTimeWindowIST(config.PAYMENT_WINDOW_IST, date);
}

function isWithinMobileLoginWindowIST(date = new Date()) {
  return isWithinTimeWindowIST(config.MOBILE_LOGIN_WINDOW_IST, date);
}

module.exports = {
  getISTTime,
  isWithinTimeWindowIST,
  isWithinPaymentWindowIST,
  isWithinMobileLoginWindowIST,
};
