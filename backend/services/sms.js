// Sends an SMS. Provider is chosen with SMS_PROVIDER in .env
//   console -> prints to terminal (testing)
//   twilio  -> real SMS through Twilio REST API (no package needed)
async function sendSms(to, body) {
  const provider = (process.env.SMS_PROVIDER || "console").toLowerCase();

  if (provider === "twilio") {
    const { TWILIO_ACCOUNT_SID: sid, TWILIO_AUTH_TOKEN: token, TWILIO_FROM: from } = process.env;
    if (!sid || !token || !from) throw new Error("Twilio keys missing in .env");
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ To: to, From: from, Body: body }),
    });
    if (!res.ok) throw new Error(`Twilio error ${res.status}: ${await res.text()}`);
    return true;
  }

  console.log(`\n[SMS -> ${to}]\n${body}\n`);
  return true;
}

module.exports = { sendSms };
