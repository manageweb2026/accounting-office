
import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Task from "@/models/Task";
import Client from "@/models/Client";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    await dbConnect();

    const body = await request.json();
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

    // ==============================
    // Vérifier le type de client
    // ==============================

    const isTemporaryClient = body.isTemporaryClient === true;

    let clientId = null;
    let temporaryClient = null;

    if (isTemporaryClient) {
      const firstName = body.temporaryClient?.firstName?.trim() || "";
      const lastName = body.temporaryClient?.lastName?.trim() || "";

      if (!firstName || !lastName) {
        return NextResponse.json(
          {
            success: false,
            message: "Veuillez saisir le nom et le prénom du client temporaire",
          },
          { status: 400 }
        );
      }

      temporaryClient = {
        firstName,
        lastName,
      };
    } else {
      if (!body.client) {
        return NextResponse.json(
          {
            success: false,
            message: "Veuillez sélectionner un client",
          },
          { status: 400 }
        );
      }

      const client = await Client.findById(body.client);

      if (!client) {
        return NextResponse.json(
          {
            success: false,
            message: "Client introuvable",
          },
          { status: 400 }
        );
      }

      clientId = client._id;
    }

    // ==============================
    // Vérifier le mode de paiement
    // ==============================

    if (!body.paymentMethod) {
      return NextResponse.json(
        {
          success: false,
          message: "Mode de paiement obligatoire",
        },
        { status: 400 }
      );
    }

    // ==============================
    // Vérifier la date limite
    // ==============================

    if (!body.dueDate || isNaN(new Date(body.dueDate).getTime())) {
      return NextResponse.json(
        {
          success: false,
          message: "Date limite invalide",
        },
        { status: 400 }
      );
    }

    // ==============================
    // Vérifier Assiette et Montant
    // ==============================

    const assiette = Number(body.assiette);
    const montant = Number(body.montant);

    if (!Number.isFinite(assiette) || assiette < 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Assiette invalide",
        },
        { status: 400 }
      );
    }

    if (!Number.isFinite(montant) || montant < 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Montant invalide",
        },
        { status: 400 }
      );
    }

    // ==============================
    // Données communes
    // ==============================

    const commonTaskData = {
      client: clientId,
      isTemporaryClient,
      temporaryClient,

      assiette,
      montant,

      paymentMethod: body.paymentMethod,
      dueDate: body.dueDate,
      notes: body.notes || "",

      createdBy: user.id,
      status: "nouvelle",
    };

    // ==============================
    // Plusieurs services
    // ==============================

    if (body.services && Array.isArray(body.services)) {
      if (body.services.length === 0) {
        return NextResponse.json(
          {
            success: false,
            message: "Aucun service sélectionné",
          },
          { status: 400 }
        );
      }

      const tasks = body.services.map((service: any) => ({
        ...commonTaskData,

        service: service._id,

        clientPrice: service.clientPrice ?? 0,
        employeePrice: service.employeePrice ?? 0,
      }));

      const createdTasks = await Task.insertMany(tasks);

      return NextResponse.json({
        success: true,
        tasks: createdTasks,
      });
    }

    // ==============================
    // Une seule tâche
    // ==============================

    if (!body.service) {
      return NextResponse.json(
        {
          success: false,
          message: "Veuillez sélectionner un service",
        },
        { status: 400 }
      );
    }

    const task = await Task.create({
      ...commonTaskData,

      service: body.service,

      clientPrice: body.clientPrice ?? 0,
      employeePrice: body.employeePrice ?? 0,
    });

    return NextResponse.json({
      success: true,
      task,
    });
  } catch (error) {
    console.error("POST /api/tasks error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Erreur serveur",
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    await dbConnect();

    const tasks = await Task.find()
      .populate("client", "firstName lastName")
      .populate("service", "name")
      .populate("employee", "firstName lastName")
      .populate("paymentMethod", "name")
      .sort({ createdAt: -1 });

    return NextResponse.json({
      success: true,
      tasks,
    });
  } catch (error) {
    console.error("GET /api/tasks error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Erreur serveur",
      },
      { status: 500 }
    );
  }
}
