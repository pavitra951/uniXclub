const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: false,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

const wrap = (body) => `
<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8"/>
    <style>
      body{background:#f3f4f4;font-family:'Segoe UI',Arial,sans-serif;margin:0}
      .w{max-width:560px;margin:32px auto;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid rgba(44,44,44,0.08);box-shadow:0 18px 48px rgba(44,44,44,0.08)}
      .h{background:linear-gradient(135deg,#853953,#612d53);padding:24px 32px}
      .logo{font-size:1.2rem;font-weight:800;color:#f3f4f4;letter-spacing:.05em}
      .b{padding:28px 32px;color:#2c2c2c}
      h2{color:#612d53;font-size:1.2rem;margin-bottom:12px}
      p{color:rgba(44,44,44,.78);line-height:1.7;margin-bottom:12px;font-size:.9rem}
      .creds{background:rgba(133,57,83,.05);border-radius:14px;padding:16px;margin:16px 0;border:1px solid rgba(133,57,83,.08)}
      .crow{display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid rgba(44,44,44,.06)}
      .crow:last-child{border-bottom:none}
      .cl{font-size:.78rem;color:rgba(44,44,44,.55)}
      .cv{font-family:monospace;color:#853953;background:rgba(133,57,83,.08);padding:2px 8px;border-radius:5px;font-size:.85rem}
      .btn{display:inline-block;background:linear-gradient(135deg,#853953,#612d53);color:#f3f4f4;font-weight:800;padding:12px 28px;border-radius:99px;text-decoration:none;font-size:.88rem;margin-top:6px}
      .note{background:rgba(97,45,83,.05);border:1px solid rgba(97,45,83,.14);border-radius:12px;padding:12px;font-size:.78rem;color:rgba(44,44,44,.62);margin-top:16px}
      .otp{display:inline-block;font-family:monospace;font-size:1.4rem;font-weight:800;letter-spacing:.3em;color:#853953;background:rgba(133,57,83,.08);padding:12px 16px;border-radius:12px;margin:8px 0 6px}
      .f{padding:18px 32px;border-top:1px solid rgba(44,44,44,.06);text-align:center;font-size:.72rem;color:rgba(44,44,44,.35)}
    </style>
  </head>
  <body>
    <div class="w">
      <div class="h"><div class="logo">uniXclub</div></div>
      <div class="b">${body}</div>
      <div class="f">© 2025 uniXclub · All rights reserved</div>
    </div>
  </body>
</html>`;

const sendWelcomeEmail = async ({ name, email, studentId, tempPassword, clubName, clubFullName, branch, year }) => {
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: `Welcome to ${clubFullName} - Student ID: ${studentId}`,
    html: wrap(`
      <h2>Welcome to ${clubFullName}!</h2>
      <p>Hi <strong style="color:#2c2c2c">${name}</strong>, your registration is confirmed.</p>
      <div class="creds">
        <div class="crow"><span class="cl">Student ID</span><span class="cv">${studentId}</span></div>
        <div class="crow"><span class="cl">Password</span><span class="cv">${tempPassword}</span></div>
        <div class="crow"><span class="cl">Branch</span><span class="cv">${branch} · ${year}</span></div>
        <div class="crow"><span class="cl">Club</span><span class="cv">${clubName}</span></div>
      </div>
      <a href="${process.env.FRONTEND_URL}" class="btn">Login to uniXclub</a>
      <div class="note">Change your password after first login. You will receive all club updates at this email.</div>
    `),
  });
};

const sendEventUpdateEmail = async ({ students, clubName, events }) => {
  const evHtml = events.map((e) => `
    <div style="border:1px solid rgba(97,45,83,.12);border-radius:12px;padding:14px;margin-bottom:10px;background:rgba(97,45,83,.03)">
      ${e.badge ? `<div style="background:#853953;color:#f3f4f4;font-size:.65rem;font-weight:800;padding:3px 10px;border-radius:99px;display:inline-block;margin-bottom:8px;text-transform:uppercase">${e.badge}</div>` : ""}
      <div style="font-size:.92rem;font-weight:700;color:#2c2c2c;margin-bottom:4px">${e.name}</div>
      <div style="font-size:.78rem;color:rgba(44,44,44,.5)">Date: ${e.date}</div>
      ${e.description ? `<p style="margin-top:8px;font-size:.82rem">${e.description}</p>` : ""}
      ${e.registrationLink ? `<a href="${e.registrationLink}" class="btn">Register for this event</a>` : ""}
    </div>
  `).join("");

  for (const s of students) {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: s.email,
      subject: `New Events from ${clubName}`,
      html: wrap(`
        <h2>New from ${clubName}</h2>
        <p>Hi ${s.name}, here are the latest updates from your club.</p>
        ${evHtml}
        <a href="${process.env.FRONTEND_URL}" class="btn">View Details</a>
      `),
    });
  }
};

const sendPasswordChangedEmail = async ({ name, email }) => {
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: "uniXclub - Password Changed",
    html: wrap(`
      <h2>Password Changed</h2>
      <p>Hi ${name}, your password was successfully changed.</p>
      <div class="note">If you did not make this change, contact admin@unixclub.edu immediately.</div>
    `),
  });
};

const sendPasswordResetOtpEmail = async ({ name, email, otp }) => {
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: "uniXclub - Password Reset OTP",
    html: wrap(`
      <h2>Reset Your Password</h2>
      <p>Hi <strong style="color:#2c2c2c">${name}</strong>, use the OTP below to reset your password.</p>
      <div class="otp">${otp}</div>
      <p>This OTP expires in 10 minutes. If you did not request this reset, you can safely ignore this email.</p>
      <div class="note">For your security, never share this OTP with anyone.</div>
    `),
  });
};

const sendEventRegistrationConfirmationEmail = async ({
  name,
  email,
  clubName,
  eventName,
  eventDate,
  submissionTime,
}) => {
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: `Registration received for ${eventName}`,
    html: wrap(`
      <h2>We received your event registration</h2>
      <p>Hi <strong style="color:#2c2c2c">${name}</strong>, your registration for <strong>${eventName}</strong> in ${clubName} is now in queue.</p>
      <div class="creds">
        <div class="crow"><span class="cl">Event</span><span class="cv">${eventName}</span></div>
        <div class="crow"><span class="cl">Date</span><span class="cv">${eventDate}</span></div>
        <div class="crow"><span class="cl">Submitted</span><span class="cv">${submissionTime}</span></div>
      </div>
      <div class="note">Selections are processed on a first-come-first-serve basis until seats are filled. You will receive another email once the admin reviews your registration.</div>
    `),
  });
};

const sendEventDecisionEmail = async ({
  name,
  email,
  clubName,
  eventName,
  eventDate,
  status,
  note,
}) => {
  const approved = status === "approved";
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: approved ? `Approved for ${eventName}` : `Update on ${eventName}`,
    html: wrap(`
      <h2>${approved ? "You're in!" : "Registration update"}</h2>
      <p>Hi <strong style="color:#2c2c2c">${name}</strong>, your registration for <strong>${eventName}</strong> from ${clubName} has been <strong>${status}</strong>.</p>
      <div class="creds">
        <div class="crow"><span class="cl">Event</span><span class="cv">${eventName}</span></div>
        <div class="crow"><span class="cl">Date</span><span class="cv">${eventDate}</span></div>
        <div class="crow"><span class="cl">Status</span><span class="cv">${status.toUpperCase()}</span></div>
      </div>
      ${note ? `<div class="note">${note}</div>` : ""}
      <a href="${process.env.FRONTEND_URL}" class="btn">${approved ? "Open student dashboard" : "View other upcoming events"}</a>
    `),
  });
};

const sendEventReminderEmail = async ({
  name,
  email,
  clubName,
  eventName,
  eventDate,
  venue,
}) => {
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: `Reminder: ${eventName} is coming up`,
    html: wrap(`
      <h2>Event reminder</h2>
      <p>Hi <strong style="color:#2c2c2c">${name}</strong>, this is your reminder for <strong>${eventName}</strong> from ${clubName}.</p>
      <div class="creds">
        <div class="crow"><span class="cl">Event</span><span class="cv">${eventName}</span></div>
        <div class="crow"><span class="cl">Date</span><span class="cv">${eventDate}</span></div>
        <div class="crow"><span class="cl">Venue</span><span class="cv">${venue || "Campus venue"}</span></div>
      </div>
      <div class="note">Arrive on time and submit your attendance form from the student dashboard after the event.</div>
    `),
  });
};

const sendCertificateEmail = async ({
  name,
  email,
  eventName,
}) => {
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: `Your ${eventName} certificate is ready`,
    html: wrap(`
      <h2>Certificate unlocked</h2>
      <p>Hi <strong style="color:#2c2c2c">${name}</strong>, your participation certificate for <strong>${eventName}</strong> is now available in your dashboard.</p>
      <a href="${process.env.FRONTEND_URL}" class="btn">Open Dashboard</a>
    `),
  });
};

module.exports = {
  sendWelcomeEmail,
  sendEventUpdateEmail,
  sendPasswordChangedEmail,
  sendPasswordResetOtpEmail,
  sendEventRegistrationConfirmationEmail,
  sendEventDecisionEmail,
  sendEventReminderEmail,
  sendCertificateEmail,
};
