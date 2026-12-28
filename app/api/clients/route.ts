
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import * as XLSX from "xlsx";

import dbConnect from "@/lib/mongodb";
import Client from "@/models/Client";

export const runtime = "nodejs";

type ImportedClient = Record<string, any>;

type PreviewClient = ImportedClient & {
  _excelRow: number;
  _valid: boolean;
  _errors: string[];
};

// توحيد أسماء الأعمدة
function normalizeHeader(value: any): string {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

// قراءة قيمة العمود حسب أسماء بديلة
function getValue(row: any, aliases: string[]): string {
  for (const alias of aliases) {
    const key = normalizeHeader(alias);

    if (row[key] !== undefined && row[key] !== null) {
      return String(row[key]).trim();
    }
  }

  return "";
}

// تحويل التاريخ
function parseDate(value: any): Date | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  if (value instanceof Date && !isNaN(value.getTime())) {
    return value;
  }

  if (typeof value === "number") {
    const parsed = XLSX.SSF.parse_date_code(value);

    if (parsed) {
      return new Date(
        Date.UTC(parsed.y, parsed.m - 1, parsed.d)
      );
    }
  }

  const str = String(value).trim();

  // Format : JJ/MM/AAAA ou JJ-MM-AAAA
  const match = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);

  if (match) {
    const day = Number(match[1]);
    const month = Number(match[2]);
    const year = Number(match[3]);

    const date = new Date(Date.UTC(year, month - 1, day));

    // منع قبول تاريخ غير صحيح مثل 31/02/2025
    if (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    ) {
      return date;
    }

    return null;
  }

  const date = new Date(str);

  return isNaN(date.getTime()) ? null : date;
}

// ربط أعمدة Excel بحقول قاعدة البيانات
function mapClient(row: any): ImportedClient {
  return {
    code_client: getValue(row, [
      "N° USER",
      "N°_USER",
      "N USER",
      "code_client",
    ]),

    firstName: getValue(row, ["FIRST_NAME", "FIRSTNAME"]),

    lastName: getValue(row, ["LAST_NAME", "LASTNAME"]),

    contact: getValue(row, ["PHONE_NUMBER"]),

    mobile: getValue(row, ["MOBILE_NUMBER"]),

    mobile2: getValue(row, ["MOBILE_NUMBER2"]),

    email: getValue(row, ["MAIL_ADDRESS"]),

    address: getValue(row, ["PERSONAL_ADDRESS"]),

    addressAr: getValue(row, ["PERSONAL_ADDRESS_AR"]),

    wilaya: getValue(row, ["WILAYA"]),

    wilayaAr: getValue(row, ["WILAYA_AR"]),

    tradeName: getValue(row, ["TRADE_NAME"]),

    tradeNameAr: getValue(row, ["TRADE_NAME_AR"]),

    socialReason: getValue(row, ["SOCIAL_REASON"]),

    socialReasonAr: getValue(row, ["SOCIAL_REASON_AR"]),

    activity: getValue(row, ["ACTIVITY"]),

    activityAr: getValue(row, ["ACTIVITY_AR"]),

    activityAddress: getValue(row, ["ACTIVITY_ADDRESS"]),

    activityAddressAr: getValue(row, ["ACTIVITY_ADDRESS_AR"]),

    nif: getValue(row, ["NIF"]),

    nis: getValue(row, ["NIS"]),

    ai: getValue(row, ["AI"]),

    rc: getValue(row, ["RC/AG/CArt", "RC"]),

    bp: getValue(row, ["BP"]),

    inspection: getValue(row, ["TAX_INSPECTION"]),

    derection: getValue(row, ["TAX_INSPECTION"]),

    taxRevenue: getValue(row, ["TAX_REVENUE"]),

    registrationDate: parseDate(row["REGISTRATIONDATE"]),

    casnos_n: getValue(row, ["N_CASNOS"]),

    cnas_n: getValue(row, ["N_CNAS"]),

    cacobathph_n: getValue(row, ["N_CACOBATPH"]),

    fileStatus: getValue(row, ["FILE_STATUS"]),

    fileManager: getValue(row, ["FILE_MANAGER"]),

    openingDate: parseDate(row["OPENINGDATE"]),

    closingDate: parseDate(row["CLOSINGDATE"]),

    remark: getValue(row, ["REMARK"]),

    isActive: true,
  };
}

// قراءة Excel مع الاحتفاظ برقم السطر الأصلي
function readExcel(buffer: Buffer) {
  const workbook = XLSX.read(buffer, {
    type: "buffer",
    cellDates: true,
  });

  const sheet = workbook.Sheets[workbook.SheetNames[0]];

  if (!sheet) {
    throw new Error("Feuille Excel introuvable");
  }

  const matrix = XLSX.utils.sheet_to_json<any[]>(sheet, {
    header: 1,
    defval: "",
    raw: true,
  });

  // البحث عن صف العناوين في أول 10 أسطر
  let headerIndex = -1;

  for (let i = 0; i < Math.min(matrix.length, 10); i++) {
    const headers = matrix[i].map(normalizeHeader);

    const hasFirstName = headers.includes("FIRSTNAME");
    const hasLastName = headers.includes("LASTNAME");

    if (hasFirstName && hasLastName) {
      headerIndex = i;
      break;
    }
  }

  if (headerIndex === -1) {
    throw new Error(
      "Colonnes FIRST_NAME et LAST_NAME introuvables"
    );
  }

  const headers = matrix[headerIndex].map(normalizeHeader);

  const rows = matrix
    .slice(headerIndex + 1)
    .map((values, index) => {
      const result: Record<string, any> = {};

      headers.forEach((header, columnIndex) => {
        if (header) {
          result[header] = values[columnIndex] ?? "";
        }
      });

      // رقم السطر الحقيقي في Excel
      result.__excelRow = headerIndex + index + 2;

      return result;
    })
    .filter((row) =>
      Object.entries(row).some(
        ([key, value]) =>
          key !== "__excelRow" &&
          String(value ?? "").trim() !== ""
      )
    );

  return rows;
}

// تطبيع القيم للمقارنة بين الصفوف
// لا نحذف الاختلافات الحقيقية بين البيانات
function normalizeCellForComparison(value: any): any {
  if (value === null || value === undefined) {
    return "";
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (typeof value === "string") {
    return value.trim().replace(/\s+/g, " ");
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : String(value);
  }

  if (typeof value === "boolean") {
    return value;
  }

  return String(value).trim();
}

// إنشاء بصمة للصف دون رقم السطر
function createRowSignature(row: ImportedClient): string {
  const entries = Object.keys(row)
    .filter((key) => key !== "__excelRow")
    .sort()
    .map((key) => [
      key,
      normalizeCellForComparison(row[key]),
    ]);

  return JSON.stringify(entries);
}

// حذف الأسطر المتطابقة تماماً فقط
// الاحتفاظ بأول ظهور
// تكرار code_client أو NIF وحده لا يؤدي إلى الحذف
function removeExactDuplicates(rows: ImportedClient[]) {
  const seen = new Set<string>();
  const uniqueRows: ImportedClient[] = [];

  let removedCount = 0;

  for (const row of rows) {
    const signature = createRowSignature(row);

    if (seen.has(signature)) {
      removedCount++;
      continue;
    }

    seen.add(signature);
    uniqueRows.push(row);
  }

  return {
    rows: uniqueRows,
    removedCount,
  };
}

// التحقق من العملاء بعد حذف الأسطر المتطابقة
function validateClients(rows: ImportedClient[]) {
  const errors: string[] = [];

  const clients: ImportedClient[] = [];
  const preview: PreviewClient[] = [];

  rows.forEach((row) => {
    const client = mapClient(row);
    const line = Number(row.__excelRow);

    const rowErrors: string[] = [];

    // Vérification du nom et du prénom
    if (!client.firstName || !client.lastName) {
      rowErrors.push("Nom ou prénom manquant");
    }

    // Vérification de l'identifiant
    if (!client.code_client && !client.nif) {
      rowErrors.push("Code client ou NIF obligatoire");
    }

    rowErrors.forEach((error) => {
      errors.push(`Ligne ${line}: ${error}`);
    });

    preview.push({
      ...client,
      _excelRow: line,
      _valid: rowErrors.length === 0,
      _errors: rowErrors,
    });

    if (rowErrors.length === 0) {
      clients.push(client);
    }
  });

  return {
    clients,
    errors,
    preview,
  };
}

// GET : قائمة العملاء
export async function GET() {
  try {
    await dbConnect();

    const clients = await Client.find().sort({
      createdAt: -1,
    });

    return NextResponse.json({
      success: true,
      clients,
    });
  } catch (error) {
    console.error("GET CLIENTS ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          "Une erreur est survenue lors de la récupération des clients",
      },
      { status: 500 }
    );
  }
}

// POST : إضافة عميل أو استيراد Excel
export async function POST(req: NextRequest) {
  try {
    await dbConnect();

    const contentType = req.headers.get("content-type") || "";

    // إضافة عميل بالطريقة العادية
    if (!contentType.includes("multipart/form-data")) {
      const body = await req.json();

      const client = await Client.create(body);

      return NextResponse.json({
        success: true,
        client,
        message: "Client ajouté avec succès",
      });
    }

    const formData = await req.formData();

    const action = String(formData.get("action") || "");
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          success: false,
          message: "Veuillez sélectionner un fichier Excel",
        },
        { status: 400 }
      );
    }

    // الحد الأقصى لحجم الملف 10 ميغابايت
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        {
          success: false,
          message: "Fichier trop volumineux (10 MB maximum)",
        },
        { status: 400 }
      );
    }

    // التحقق من الامتداد
    const extension = file.name.split(".").pop()?.toLowerCase();

    if (!["xlsx", "xls"].includes(extension || "")) {
      return NextResponse.json(
        {
          success: false,
          message: "Format Excel non accepté",
        },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // قراءة جميع الأسطر
    const originalRows = readExcel(buffer);

    // حذف الأسطر المتطابقة تماماً فقط
    const {
      rows,
      removedCount,
    } = removeExactDuplicates(originalRows);

    // التحقق من الأسطر المتبقية
    const {
      clients,
      errors,
      preview,
    } = validateClients(rows);

    const invalidRows = preview.length - clients.length;

    // معاينة Excel
    if (action === "preview") {
      return NextResponse.json({
        success: true,
        totalRows: originalRows.length,
        uniqueRows: rows.length,
        removedDuplicates: removedCount,
        validRows: clients.length,
        invalidRows,
        errors,
        preview,
      });
    }

    if (action !== "import") {
      return NextResponse.json(
        {
          success: false,
          message: "Action non valide",
        },
        { status: 400 }
      );
    }

    // لا نمنع الاستيراد بسبب وجود صفوف غير صالحة
    // نمنعه فقط إذا لم يوجد أي عميل صالح
    if (clients.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Aucun client valide à importer",
          totalRows: originalRows.length,
          uniqueRows: rows.length,
          removedDuplicates: removedCount,
          validRows: 0,
          invalidRows,
          errors,
          preview,
        },
        { status: 400 }
      );
    }

    // بدء معاملة MongoDB
    const session = await mongoose.startSession();

    let imported = 0;

    try {
      await session.withTransaction(async () => {
        // تعطيل العملاء القدامى
        await Client.updateMany(
          {},
          {
            $set: {
              isActive: false,
            },
          },
          { session }
        );

        // إنشاء سجل مستقل لكل عميل صالح
        // لا نستعمل code_client أو NIF كمفتاح للدمج
        const documents = clients.map((client) => ({
          ...client,
          isActive: true,
        }));

        const result = await Client.insertMany(documents, {
          session,
          ordered: true,
        });

        imported = result.length;
      });
    } finally {
      await session.endSession();
    }

    // نتيجة الاستيراد
    return NextResponse.json({
      success: true,
      imported,
      totalRows: originalRows.length,
      uniqueRows: rows.length,
      removedDuplicates: removedCount,
      validRows: clients.length,
      invalidRows,
      message:
        `Importation terminée : ${imported} clients importés. ` +
        `${removedCount} lignes identiques supprimées. ` +
        `${invalidRows} lignes invalides ignorées.`,
    });
  } catch (error) {
    console.error("CLIENT IMPORT ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Une erreur est survenue lors de l'importation",
      },
      { status: 500 }
    );
  }
}
