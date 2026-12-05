import { NextRequest, NextResponse } from "next/server";

import dbConnect from "@/lib/mongodb";
import Service from "@/models/Service";

const PRICE_FIELDS = [
  "Prix_Traitement_chifré",
  "Prix_Traitement_néant",
  "Prix_secretaireC",
  "Prix_secretaireN",
  "Prix_service_Agent",
  "Prix_Agent",
] as const;

const RECURRENCES = [
  "mensuel",
  "trimestriel",
  "semestriel",
  "annuel",
  "ponctuel",
];

function validDate(value: unknown): boolean {
  if (value === undefined || value === null || value === "") {
    return true;
  }

  if (typeof value !== "string") {
    return false;
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function validPrice(value: unknown): boolean {
  if (value === undefined || value === null || value === "") {
    return true;
  }

  const number = Number(value);

  return Number.isFinite(number) && number >= 0;
}

// جلب الخدمات النشطة
export async function GET() {
  try {
    await dbConnect();

    const services = await Service.find({
      isActive: true,
    }).sort({ createdAt: -1 });

    return NextResponse.json({
      success: true,
      services,
    });
  } catch (error) {
    console.error("GET SERVICES ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Erreur lors du chargement des services.",
      },
      { status: 500 }
    );
  }
}

// إضافة خدمة جديدة
export async function POST(request: NextRequest) {
  try {
    await dbConnect();

    const body = await request.json();

    const name = String(body.name ?? "").trim();

    if (!name) {
      return NextResponse.json(
        {
          success: false,
          message: "Le nom du service est obligatoire.",
        },
        { status: 400 }
      );
    }

    for (const field of PRICE_FIELDS) {
      if (!validPrice(body[field])) {
        return NextResponse.json(
          {
            success: false,
            message: `Prix invalide : ${field}`,
          },
          { status: 400 }
        );
      }
    }

    if (!validDate(body.date_recurent)) {
      return NextResponse.json(
        {
          success: false,
          message: "Date récurrente invalide.",
        },
        { status: 400 }
      );
    }

    if (!validDate(body.date_limite)) {
      return NextResponse.json(
        {
          success: false,
          message: "Date limite invalide.",
        },
        { status: 400 }
      );
    }

    const isRecurring = body.isRecurring === true;

    let recurrence = body.recurrence || null;

    if (
      isRecurring &&
      !RECURRENCES.includes(recurrence)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Veuillez sélectionner une récurrence valide.",
        },
        { status: 400 }
      );
    }

    if (!isRecurring) {
      recurrence = null;
    }

    const serviceData: Record<string, unknown> = {
      name,
      description: String(body.description ?? ""),
      direction: String(body.direction ?? ""),
      date_recurent: body.date_recurent || "",
      date_limite: body.date_limite || "",
      isRecurring,
      recurrence,
      isActive: true,
    };

    for (const field of PRICE_FIELDS) {
      serviceData[field] =
        body[field] === "" ||
        body[field] === undefined ||
        body[field] === null
          ? 0
          : Number(body[field]);
    }

    const service = await Service.create(serviceData);

    return NextResponse.json(
      {
        success: true,
        message: "Service ajouté avec succès.",
        service,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST SERVICE ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Erreur lors de l'ajout du service.",
      },
      { status: 500 }
    );
  }
}