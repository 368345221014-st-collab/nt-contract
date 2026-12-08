export const GOOGLE_APPS_SCRIPT_TEMPLATE = `const SHEET_NAME = "Contracts";
const SETTINGS_SHEET_NAME = "Config";

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow([
      "id",
      "serviceType",
      "circuitId",
      "promotion",
      "speed",
      "price",
      "expiryDate",
      "notified30",
      "notified15"
    ]);
  }
  return sheet;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  const sheet = getOrCreateSheet();
  const values = sheet.getDataRange().getValues();
  const data = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    if (!row[0]) continue;
    let exp = row[6];
    if (exp instanceof Date) {
      exp = Utilities.formatDate(exp, Session.getScriptTimeZone(), "yyyy-MM-dd");
    }
    data.push({
      id: String(row[0]),
      serviceType: String(row[1]),
      circuitId: String(row[2]),
      promotion: String(row[3]),
      speed: String(row[4]),
      price: Number(row[5]) || 0,
      expiryDate: String(exp),
      notified30: String(row[7] || ""),
      notified15: String(row[8] || "")
    });
  }
  return jsonResponse({ status: "success", data: data });
}

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);
    const sheet = getOrCreateSheet();
    const action = payload.action;

    if (action === "create") {
      const d = payload.data;
      sheet.appendRow([
        d.id,
        d.serviceType,
        d.circuitId,
        d.promotion,
        d.speed,
        Number(d.price) || 0,
        d.expiryDate,
        "",
        ""
      ]);
      return jsonResponse({ status: "success", message: "Created" });
    }

    if (action === "update") {
      const d = payload.data;
      const values = sheet.getDataRange().getValues();
      for (let i = 1; i < values.length; i++) {
        if (String(values[i][0]) === String(d.id)) {
          const oldExpiry = values[i][6] instanceof Date
            ? Utilities.formatDate(values[i][6], Session.getScriptTimeZone(), "yyyy-MM-dd")
            : String(values[i][6]);
          const resetFlags = oldExpiry !== String(d.expiryDate);
          sheet.getRange(i + 1, 2, 1, 8).setValues([[
            d.serviceType,
            d.circuitId,
            d.promotion,
            d.speed,
            Number(d.price) || 0,
            d.expiryDate,
            resetFlags ? "" : (values[i][7] || ""),
            resetFlags ? "" : (values[i][8] || "")
          ]]);
          return jsonResponse({ status: "success", message: "Updated" });
        }
      }
      return jsonResponse({ status: "error", message: "Contract ID not found" });
    }

    if (action === "delete") {
      const values = sheet.getDataRange().getValues();
      for (let i = 1; i < values.length; i++) {
        if (String(values[i][0]) === String(payload.id)) {
          sheet.deleteRow(i + 1);
          return jsonResponse({ status: "success", message: "Deleted" });
        }
      }
      return jsonResponse({ status: "error", message: "Contract ID not found" });
    }

    if (action === "testEmail") {
      const recipient = (payload.email && payload.email.trim()) || Session.getActiveUser().getEmail();
      if (payload.email && payload.email.trim()) {
        PropertiesService.getScriptProperties().setProperty("NOTIFY_EMAIL", payload.email.trim());
      }
      MailApp.sendEmail({
        to: recipient,
        subject: "[NT Contract Alert] ทดสอบการส่งแจ้งเตือน Gmail สำเร็จ",
        body: "ระบบแจ้งเตือนวันหมดสัญญา NT (National Telecom) เชื่อมต่อกับ Google Apps Script และ Gmail เรียบร้อยแล้ว"
      });
      return jsonResponse({ status: "success", message: "ส่งอีเมลทดสอบไปยัง " + recipient + " แล้ว" });
    }

    return jsonResponse({ status: "error", message: "Unknown action" });
  } catch (err) {
    return jsonResponse({ status: "error", message: err.toString() });
  }
}

// ตั้งค่า Time-driven Trigger ให้รันฟังก์ชันนี้ทุกวันเวลา 08:00 น.
function checkExpiringContracts() {
  const sheet = getOrCreateSheet();
  const values = sheet.getDataRange().getValues();
  const recipient = PropertiesService.getScriptProperties().getProperty("NOTIFY_EMAIL")
    || Session.getActiveUser().getEmail();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    if (!row[0] || !row[6]) continue;
    const expiry = new Date(row[6]);
    expiry.setHours(0, 0, 0, 0);
    const diffDays = Math.round((expiry.getTime() - today.getTime()) / 86400000);

    if (diffDays <= 30 && diffDays > 15 && row[7] !== "SENT") {
      MailApp.sendEmail({
        to: recipient,
        subject: "[NT Alert - ล่วงหน้า 1 เดือน] สัญญา " + row[2] + " เหลือ " + diffDays + " วัน",
        body: "บริการ: " + row[1] + "\\nหมายเลข: " + row[2] + "\\nโปรโมชั่น: " + row[3] + "\\nวันหมดสัญญา: " + row[6]
      });
      sheet.getRange(i + 1, 8).setValue("SENT");
    } else if (diffDays <= 15 && row[8] !== "SENT") {
      MailApp.sendEmail({
        to: recipient,
        subject: "[NT Alert - ด่วน!] สัญญา " + row[2] + (diffDays <= 0 ? " หมดสัญญาแล้ว" : " เหลือ " + diffDays + " วัน"),
        body: "บริการ: " + row[1] + "\\nหมายเลข: " + row[2] + "\\nโปรโมชั่น: " + row[3] + "\\nวันหมดสัญญา: " + row[6]
      });
      sheet.getRange(i + 1, 9).setValue("SENT");
    }
  }
}
`;
