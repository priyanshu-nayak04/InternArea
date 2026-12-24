const UAParser = require("ua-parser-js");

function parseClientInfo(req) {
  const uaString = req.headers["user-agent"] || "";
  const parser = new UAParser(uaString);
  const result = parser.getResult();

  const forwarded = req.headers["x-forwarded-for"];
  const ipAddress =
    (typeof forwarded === "string" ? forwarded.split(",")[0].trim() : null) ||
    req.socket?.remoteAddress ||
    req.ip ||
    "127.0.0.1";

  let deviceType = "desktop";
  if (result.device?.type === "mobile") deviceType = "mobile";
  else if (result.device?.type === "tablet") deviceType = "tablet";
  else if (uaString.toLowerCase().includes("laptop")) deviceType = "laptop";

  const browser = result.browser?.name || "Unknown";
  const browserVersion = result.browser?.version || "";
  const os = result.os?.name ? `${result.os.name} ${result.os.version || ""}`.trim() : "Unknown";
  const deviceModel = result.device?.model
    ? `${result.device.vendor || ""} ${result.device.model}`.trim()
    : os;

  const fingerprint = `${browser}|${os}|${deviceType}`;

  return {
    ipAddress,
    browser,
    browserVersion,
    os,
    deviceType,
    deviceModel,
    fingerprint,
    location: ipAddress === "127.0.0.1" || ipAddress === "::1" ? "Localhost (IN)" : "Approximate Region",
  };
}

async function lookupLocation(ipAddress) {
  if (!ipAddress || ipAddress === "127.0.0.1" || ipAddress === "::1" || ipAddress.startsWith("192.168.") || ipAddress.startsWith("10.")) {
    return "Localhost (IN)";
  }
  try {
    const axios = require("axios");
    const res = await axios.get(`http://ip-api.com/json/${ipAddress}?fields=city,regionName,countryCode,status`, {
      timeout: 2500,
    });
    if (res.data?.status === "success") {
      return [res.data.city, res.data.regionName, res.data.countryCode].filter(Boolean).join(", ");
    }
  } catch (e) {
    // Graceful fallback
  }
  return "Approximate Region";
}

module.exports = { parseClientInfo, lookupLocation };
