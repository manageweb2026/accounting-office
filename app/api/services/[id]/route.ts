import { NextRequest, NextResponse } from "next/server";

import dbConnect from "@/lib/mongodb";
import Service from "@/models/Service";

type Params = Promise<{
  id: string;
}>;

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

  if (typeof value !== "string") return false;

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

// تعديل خدمة
export async function PUT(
  request: NextRequest,
  { params }: { params: Params }
) {
  try {
    await dbConnect();

    const { id } = await params;

    if (!/^[a-f\d]{24}$/i.test(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Identifiant invalide.",
        },
        { status: 400 }
      );
    }

    const body = await request.json();

    const service = await Service.findById(id);

    if (!service || !service.isActive) {
      return NextResponse.json(
        {
          success: false,
          message: "Service introuvable.",
        },
        { status: 404 }
      );
    }

    // الاسم
    if (body.name !== undefined) {
      const name = String(body.name).trim();

      if (!name) {
        return NextResponse.json(
          {
            success: false,
            message: "Le nom du service est obligatoire.",
          },
          { status: 400 }
        );
      }

      service.name = name;
    }

    // الوصف والاتجاه
    if (body.description !== undefined) {
      service.description = String(body.description ?? "");
    }

    if (body.direction !== undefined) {
      service.direction = String(body.direction ?? "");
    }

    // التواريخ
    for (const field of ["date_recurent", "date_limite"] as const) {
      if (body[field] !== undefined) {
        if (!validDate(body[field])) {
          return NextResponse.json(
            {
              success: false,
              message: `Date invalide : ${field}`,
            },
            { status: 400 }
          );
        }

        service.set(field, body[field] || "");
      }
    }

    // الأسعار
    for (const field of PRICE_FIELDS) {
      if (body[field] !== undefined) {
        if (!validPrice(body[field])) {
          return NextResponse.json(
            {
              success: false,
              message: `Prix invalide : ${field}`,
            },
            { status: 400 }
          );
        }

        service.set(
          field,
          body[field] === "" || body[field] === null
            ? 0
            : Number(body[field])
        );
      }
    }

    // التكرار
    if (body.isRecurring !== undefined) {
      service.isRecurring = body.isRecurring === true;
    }

    if (body.recurrence !== undefined) {
      service.recurrence = body.recurrence || null;
    }

    if (
      service.isRecurring &&
      !RECURRENCES.includes(service.recurrence as string)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Veuillez sélectionner une récurrence valide.",
        },
        { status: 400 }
      );
    }

    if (!service.isRecurring) {
      service.recurrence = null;
    }

    await service.save();

    return NextResponse.json({
      success: true,
      message: "Service modifié avec succès.",
      service,
    });
  } catch (error) {
    console.error("PUT SERVICE ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Erreur lors de la modification du service.",
      },
      { status: 500 }
    );
  }
}

// أرشفة خدمة بدلاً من حذفها
export async function DELETE(
  request: NextRequest,
  { params }: { params: Params }
) {
  try {
    await dbConnect();

    const { id } = await params;

    if (!/^[a-f\d]{24}$/i.test(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Identifiant invalide.",
        },
        { status: 400 }
      );
    }

    const service = await Service.findByIdAndUpdate(
      id,
      { $set: { isActive: false } },
      { new: true }
    );

    if (!service) {
      return NextResponse.json(
        {
          success: false,
          message: "Service introuvable.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Service archivé avec succès.",
      service,
    });
  } catch (error) {
    console.error("DELETE SERVICE ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Erreur lors de l'archivage du service.",
      },
      { status: 500 }
    );
  }
}