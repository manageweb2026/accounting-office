
import { NextRequest, NextResponse } from "next/server";

import dbConnect from "@/lib/mongodb";

import Task from "@/models/Task";
import Service from "@/models/Service";

import { getCurrentUser } from "@/lib/auth";

// ==========================================
// POST : Création d'une nouvelle tâche
// ==========================================

export async function POST(request: NextRequest) {
  try {
    await dbConnect();

    const user = await getCurrentUser(request);

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Utilisateur non autorisé",
        },
        { status: 401 }
      );
    }

    const body = await request.json();

    // Vérification du service
    const service = await Service.findById(body.service);

    if (!service) {
      return NextResponse.json(
        {
          success: false,
          message: "Service introuvable",
        },
        { status: 404 }
      );
    }

    // Vérification des valeurs numériques
    const assiette = Number(body.assiette ?? 0);
    const montant = Number(body.montant ?? 0);

    if (!Number.isFinite(assiette) || !Number.isFinite(montant)) {
      return NextResponse.json(
        {
          success: false,
          message: "Assiette ou montant invalide",
        },
        { status: 400 }
      );
    }

    // Création de la tâche
    const task = await Task.create({
      client: body.client,

      service: body.service,

      clientPrice: service.clientPrice,
      employeePrice: service.employeePrice,

      // Nouveaux champs
      assiette,
      montant,

      createdBy: user.id,

      dueDate: body.dueDate,
      notes: body.notes,

      status: "nouvelle",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Tâche créée avec succès",
        task,
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("Erreur POST tasks:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Erreur serveur",
      },
      { status: 500 }
    );
  }
}

// ==========================================
// GET : Récupération des tâches
// ==========================================

export async function GET() {
  try {
    await dbConnect();

    const tasks = await Task.find({
      sentToEmployee: true,
      status: "nouvelle",
      employee: null,
    })
      // Récupération des informations complètes
      .populate("client")
      .populate("service")
      .populate("paymentMethod")
      .populate("createdBy")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      tasks: tasks.map((task: any) => ({
        ...task,

        // Garantir la présence des deux champs
        assiette: task.assiette ?? 0,
        montant: task.montant ?? 0,
      })),
    });

  } catch (error) {
    console.error("Erreur GET tasks:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Erreur serveur",
      },
      { status: 500 }
    );
  }
}
