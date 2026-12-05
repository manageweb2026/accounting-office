
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import * as XLSX from "xlsx";

import dbConnect from "@/lib/mongodb";
import Service from "@/models/Service";

export const runtime = "nodejs";

type ImportedService = {
  name: string;
  description: string;
  direction: string;
  date_recurent: string;
  date_limite: string;

  Prix_Traitement_chifré: number;
  Prix_Traitement_néant: number;
  Prix_secretaireC: number;
  Prix_secretaireN: number;
  Prix_service_Agent: number;
  Prix_Agent: number;

  isRecurring: boolean;
  recurrence: string;
  isActive: boolean;
};

type ImportError = {
  row: number;
  message: string;
};

// ربط أسماء أعمدة Excel بحقوق قاعدة البيانات
const HEADER_ALIASES: Record<string, string> = {
  piece: "name",
  name: "name",
  "nom de service": "name",

  dirlieu: "direction",
  direction: "direction",

  description: "description",

  "date recurrent": "date_recurent",
  "date récurrent": "date_recurent",
  date_recurrent: "date_recurent",
  date_recurent: "date_recurent",

  "dernier delai": "date_limite",
  "dernier délai": "date_limite",
  date_limite: "date_limite",
};

function normalizeText(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
}

function getText(value: unknown): string {
  return String(value ?? "").trim();
}

function formatDate(
  year: number,
  month: number,
  day: number
): string | null {
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return [
    String(year).padStart(4, "0"),
    String(month).padStart(2, "0"),
    String(day).padStart(2, "0"),
  ].join("-");
}

// قراءة التواريخ من Excel
function parseExcelDate(value: unknown): string | null {
  if (value === undefined || value === null || value === "") {
    return "-";
  }

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;

    return formatDate(
      value.getFullYear(),
      value.getMonth() + 1,
      value.getDate()
    );
  }

  if (typeof value === "number") {
    if (!Number.isFinite(value) || value < 1) return null;

    const excelDate = XLSX.SSF.parse_date_code(value);

    if (!excelDate) return null;

    return formatDate(
      excelDate.y,
      excelDate.m,
      excelDate.d
    );
  }

  const text = getText(value).toLowerCase();

  if (!text) return "-";

  // YYYY-MM-DD
  let match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);

  if (match) {
    return formatDate(
      Number(match[1]),
      Number(match[2]),
      Number(match[3])
    );
  }

  // DD/MM/YYYY أو DD-MM-YYYY
  match = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(text);

  if (match) {
    return formatDate(
      Number(match[3]),
      Number(match[2]),
      Number(match[1])
    );
  }

  // التواريخ الفرنسية مثل 01-mars و20-juin
  const frenchMonths: Record<string, string> = {
    janvier: "janvier",
    janv: "janvier",
    jan: "janvier",
    fevrier: "février",
    fevr: "février",
    fev: "février",
    mars: "mars",
    mar: "mars",
    avril: "avril",
    avr: "avril",
    mai: "mai",
    juin: "juin",
    juillet: "juillet",
    juil: "juillet",
    aout: "août",
    aou: "août",
    septembre: "septembre",
    sept: "septembre",
    octobre: "octobre",
    oct: "octobre",
    novembre: "novembre",
    nov: "novembre",
    decembre: "décembre",
    dec: "décembre",
  };

  match = /^(\d{1,2})[-\s]([a-zéûôî]+)$/i.exec(text);

  if (match) {
    const day = Number(match[1]);
    const month = frenchMonths[normalizeText(match[2])];

    if (!month || day < 1 || day > 31) {
      return null;
    }

    return `${String(day).padStart(2, "0")}-${month}`;
  }

  return null;
}

// قراءة الصفوف وتحديد الأعمدة
function readHorizontalRows(rows: unknown[][]) {
  for (
    let headerIndex = 0;
    headerIndex < Math.min(rows.length, 15);
    headerIndex++
  ) {
    const headers = rows[headerIndex].map(
      (value) => HEADER_ALIASES[normalizeText(value)] || ""
    );

    const nameIndex = headers.indexOf("name");

    if (nameIndex !== -1) {
      const directionIndex = headers.indexOf("direction");
      const descriptionIndex = headers.indexOf("description");
      const recurrentIndex = headers.indexOf("date_recurent");
      const limitIndex = headers.indexOf("date_limite");

      return {
        data: rows.slice(headerIndex + 1).map((row, index) => ({
          name: row[nameIndex] ?? "",
          direction:
            directionIndex === -1 ? "" : row[directionIndex] ?? "",
          description:
            descriptionIndex === -1 ? "" : row[descriptionIndex] ?? "",
          date_recurent:
            recurrentIndex === -1 ? "" : row[recurrentIndex] ?? "",
          date_limite:
            limitIndex === -1 ? "" : row[limitIndex] ?? "",
          excelRow: headerIndex + index + 2,
        })),
      };
    }
  }

  // عند عدم وجود عناوين، نفترض الترتيب التالي:
  // PIECE | DIRLIEU | date recurrent | Dernier délai
  return {
    data: rows.map((row, index) => ({
      name: row[0] ?? "",
      direction: row[1] ?? "",
      description: "",
      date_recurent: row[2] ?? "",
      date_limite: row[3] ?? "",
      excelRow: index + 1,
    })),
  };
}

// قراءة البيانات والتحقق من التواريخ
function readAndValidateExcel(buffer: ArrayBuffer): {
  services: ImportedService[];
  errors: ImportError[];
} {
  const workbook = XLSX.read(buffer, {
    type: "array",
    cellDates: true,
  });

  const firstSheetName = workbook.SheetNames[0];

  if (!firstSheetName) {
    throw new Error("Le fichier Excel ne contient aucune feuille.");
  }

  const worksheet = workbook.Sheets[firstSheetName];

  const rows = XLSX.utils.sheet_to_json<unknown[]>(
    worksheet,
    {
      header: 1,
      defval: "",
      blankrows: false,
      raw: true,
    }
  );

  if (!rows.length) {
    throw new Error("Le fichier Excel est vide.");
  }

  const { data } = readHorizontalRows(rows);

  const services: ImportedService[] = [];
  const errors: ImportError[] = [];

  for (const item of data) {
    const name = getText(item.name);
    const direction = getText(item.direction) || "-";
    const description = getText(item.description) || "-";

    // تجاهل الصفوف الفارغة أو التي لا تحتوي على اسم خدمة
    if (!name || normalizeText(name) === "0") {
      continue;
    }

    const date_recurent = parseExcelDate(item.date_recurent);
    const date_limite = parseExcelDate(item.date_limite);

    const rowErrors: string[] = [];

    if (date_recurent === null) {
      rowErrors.push(
        `Date récurrente invalide : ${getText(item.date_recurent)}`
      );
    }

    if (date_limite === null) {
      rowErrors.push(
        `Date limite invalide : ${getText(item.date_limite)}`
      );
    }

    // التحقق من ترتيب التاريخين عندما يكونان بصيغة YYYY-MM-DD
    if (
      date_recurent &&
      date_limite &&
      /^\d{4}-\d{2}-\d{2}$/.test(date_recurent) &&
      /^\d{4}-\d{2}-\d{2}$/.test(date_limite) &&
      date_limite < date_recurent
    ) {
      rowErrors.push(
        "La date limite doit être après la date récurrente."
      );
    }

    if (rowErrors.length > 0) {
      errors.push({
        row: item.excelRow,
        message: rowErrors.join(" "),
      });

      continue;
    }

    // لا يوجد فحص للتكرار: كل سطر صحيح يتم استيراده
    services.push({
      name,
      description,
      direction,

      date_recurent: date_recurent ?? "-",
      date_limite: date_limite ?? "-",

      Prix_Traitement_chifré: 0,
      Prix_Traitement_néant: 0,

      Prix_secretaireC: 0,
      Prix_secretaireN: 0,

      Prix_service_Agent: 0,
      Prix_Agent: 0,

      isRecurring: true,
      recurrence: "annuel",

      isActive: true,
    });
  }

  if (services.length === 0 && errors.length === 0) {
    errors.push({
      row: 0,
      message: "Aucune donnée à importer.",
    });
  }

  return {
    services,
    errors,
  };
}

// API الاستيراد
export async function POST(request: NextRequest) {
  let session: mongoose.ClientSession | undefined;

  try {
    await dbConnect();

    const formData = await request.formData();

    const file = formData.get("file");
    const action = getText(formData.get("action"));

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          success: false,
          message: "Veuillez sélectionner un fichier Excel.",
        },
        { status: 400 }
      );
    }

    if (!["preview", "import"].includes(action)) {
      return NextResponse.json(
        {
          success: false,
          message: "Action invalide.",
        },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Le fichier est vide.",
        },
        { status: 400 }
      );
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        {
          success: false,
          message: "Le fichier ne doit pas dépasser 10 Mo.",
        },
        { status: 400 }
      );
    }

    const extension = file.name.split(".").pop()?.toLowerCase();

    if (!["xlsx", "xls"].includes(extension || "")) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Format invalide. Utilisez un fichier Excel (.xlsx ou .xls).",
        },
        { status: 400 }
      );
    }

    const buffer = await file.arrayBuffer();

    const { services, errors } = readAndValidateExcel(buffer);

    // المعاينة
    if (action === "preview") {
      return NextResponse.json({
        success: errors.length === 0,
        action: "preview",
        services,
        errors,
        total: services.length,
        errorCount: errors.length,
      });
    }

    // منع الاستيراد إذا وجدت أخطاء في التواريخ
    if (errors.length > 0) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Le fichier contient des erreurs. Corrigez-les avant l'importation.",
          services,
          errors,
          total: services.length,
          errorCount: errors.length,
        },
        { status: 400 }
      );
    }

    if (services.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Aucun service à importer.",
        },
        { status: 400 }
      );
    }

    // أرشفة الخدمات القديمة وإضافة الخدمات الجديدة
    session = await mongoose.startSession();

    let archivedCount = 0;
    let importedCount = 0;

    await session.withTransaction(async () => {
      const archiveResult = await Service.updateMany(
        { isActive: true },
        {
          $set: {
            isActive: false,
          },
        },
        { session }
      );

      archivedCount = archiveResult.modifiedCount;

      const insertedServices = await Service.insertMany(
        services,
        {
          session,
          ordered: true,
        }
      );

      importedCount = insertedServices.length;
    });

    return NextResponse.json({
      success: true,
      message: "Importation effectuée avec succès.",
      archivedCount,
      importedCount,
    });

  } catch (error) {
    console.error("IMPORT SERVICES ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Erreur lors de l'importation des services.",
      },
      { status: 500 }
    );

  } finally {
    if (session) {
      await session.endSession();
    }
  }
}
