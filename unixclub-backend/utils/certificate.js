const fs = require("fs");
const path = require("path");
const PDFDocument = require("pdfkit");

const CLUB_LOGO_FILES = {
  ncc: "ncc2.jpeg",
  nss: "nss2.jpeg",
  rotaract: "rotaract2.jpeg",
  cultural: "cultural2.jpeg",
  "student-council": "studentcouncil2.jpeg",
  council: "studentcouncil2.jpeg",
  itclub: "itclub.jpeg",
};

const resolveClubLogo = (clubId) => {
  const fileName = CLUB_LOGO_FILES[clubId];
  if (!fileName) return null;
  const logoPath = path.resolve(__dirname, "../../unixclub-frontend/src/images/clubs", fileName);
  return fs.existsSync(logoPath) ? logoPath : null;
};

const generateCertificatePdf = ({ student, club, event }) =>
  new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 40 });
    const chunks = [];

    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.rect(0, 0, 595, 842).fill("#fbf8ff");

    doc.save();
    doc.circle(100, 90, 130).fillOpacity(0.22).fill("#E491C9");
    doc.circle(500, 160, 160).fillOpacity(0.16).fill("#98dfff");
    doc.circle(430, 720, 180).fillOpacity(0.12).fill("#982598");
    doc.restore();

    doc.roundedRect(28, 28, 539, 786, 28).lineWidth(2).stroke("#982598");
    doc.roundedRect(42, 42, 511, 758, 22).lineWidth(0.8).stroke("#E491C9");

    const clubLogoPath = resolveClubLogo(club.id);
    if (clubLogoPath) {
      doc.roundedRect(252, 52, 92, 92, 24).fillAndStroke("#ffffff", "#E491C9");
      doc.image(clubLogoPath, 262, 62, {
        fit: [72, 72],
        align: "center",
        valign: "center",
      });
    }

    doc.fillColor("#982598").fontSize(13).text("UNIXCLUB RECOGNITION SERIES", 40, 164, { align: "center" });
    doc.fontSize(33).fillColor("#15173D").text("Certificate of Participation", 40, 194, { align: "center" });
    doc.fontSize(15).fillColor("#5a5e8a").text("Awarded for verified attendance and participation", 40, 239, { align: "center" });

    doc.roundedRect(150, 278, 296, 40, 20).fillAndStroke("#15173D", "#15173D");
    doc.fillColor("#ffffff").fontSize(12).text(club.fullName || club.name, 150, 292, { align: "center", width: 296 });

    doc.fillColor("#6c6e9c").fontSize(14).text("Presented to", 40, 362, { align: "center" });
    doc.fontSize(30).fillColor("#15173D").text(student.name, 40, 390, { align: "center" });
    doc.fontSize(14).fillColor("#5a5e8a").text(`${student.branch} | ${student.year} | ID ${student.studentId}`, 40, 432, { align: "center" });
    doc.fontSize(16).fillColor("#15173D").text(
      `for successfully taking part in ${event.name}`,
      90,
      484,
      { width: 415, align: "center" }
    );
    doc.fontSize(13).fillColor("#5a5e8a").text(
      `Club: ${club.fullName || club.name}`,
      40,
      534,
      { align: "center" }
    );
    doc.fontSize(13).fillColor("#5a5e8a").text(
      `Event Date: ${event.date}${event.venue ? ` | Venue: ${event.venue}` : ""}`,
      40,
      558,
      { align: "center" }
    );

    if (student.profilePhoto?.startsWith("data:image")) {
      try {
        const base64 = student.profilePhoto.split(",")[1];
        const photoBuffer = Buffer.from(base64, "base64");
        doc.roundedRect(227, 592, 140, 140, 24).fillAndStroke("#ffffff", "#E491C9");
        doc.image(photoBuffer, 235, 600, {
          fit: [124, 124],
          align: "center",
          valign: "center",
        });
      } catch (error) {
        // Ignore invalid image payloads so certificate generation still succeeds.
      }
    }

    doc.moveTo(95, 748).lineTo(235, 748).stroke("#15173D");
    doc.moveTo(360, 748).lineTo(500, 748).stroke("#15173D");
    doc.fontSize(11).fillColor("#4b4e78").text("Student Signature", 110, 756);
    doc.text(`${club.name} Coordinator`, 374, 756);

    doc.roundedRect(176, 698, 240, 30, 14).fillAndStroke("#f4e5f7", "#E491C9");
    doc.fillColor("#982598").fontSize(11).text("Verified by uniXclub participation engine", 176, 707, { align: "center", width: 240 });

    doc.fontSize(10).fillColor("#6c6e9c").text(
      `Generated on ${new Date().toLocaleDateString("en-IN")}`,
      40,
      790,
      { align: "center" }
    );

    doc.end();
  });

module.exports = {
  generateCertificatePdf,
};
