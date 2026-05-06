const QRCode = require("qrcode");

const buildQrDataUrl = async (payload) => QRCode.toDataURL(payload, {
  errorCorrectionLevel: "M",
  type: "image/png",
  width: 280,
  margin: 1,
  color: {
    dark: "#15173D",
    light: "#FFFFFF",
  },
});

module.exports = {
  buildQrDataUrl,
};
