const sendOtpSms = async ({ phone, otp, name }) => {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_PHONE_NUMBER;

  if (!sid || !token || !from) {
    throw new Error("SMS delivery is not configured on this server");
  }

  const body = new URLSearchParams({
    To: phone.startsWith("+") ? phone : `+91${phone}`,
    From: from,
    Body: `uniXclub OTP for ${name}: ${otp}. It expires in 10 minutes.`,
  });

  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`SMS provider rejected the request: ${text}`);
  }
};

module.exports = {
  sendOtpSms,
};
