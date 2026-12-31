
import { NextRequest, NextResponse } from "next/server";

import dbConnect from "@/lib/mongodb";
import Task from "@/models/Task";

import { getCurrentUser } from "@/lib/auth";

type Params = Promise<{
  id: string;
}>;

export async function PUT(
  request: NextRequest,
  { params }: { params: Params }
) {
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

    const { id } = await params;

    const body = await request.json().catch(() => ({}));

    const action = body.action || "take";

    const existingTask = await Task.findById(id);

    if (!existingTask) {
      return NextResponse.json(
        {
          success: false,
          message: "Tâche introuvable",
        },
        { status: 404 }
      );
    }

    // ==========================================
    // ACTION : Retourner à la secrétaire
    // ==========================================

    if (action === "return") {

      // لا نسمح بإرجاع مهمة غير مرسلة للموظفين
      if (existingTask.sentToEmployee !== true) {
        return NextResponse.json(
          {
            success: false,
            message: "Cette tâche est déjà chez la secrétaire",
          },
          { status: 400 }
        );
      }

      // إذا كانت المهمة مأخوذة، يجب أن تكون للموظف الحالي
      if (
        existingTask.employee &&
        existingTask.employee.toString() !== user.id.toString()
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "Cette tâche appartient à un autre employé",
          },
          { status: 403 }
        );
      }

      // السماح بإرجاع المهمة سواء تم أخذها أم لا
      const task = await Task.findOneAndUpdate(
        {
          _id: id,
          sentToEmployee: true,
          $or: [
            { employee: null },
            { employee: { $exists: false } },
            { employee: user.id },
          ],
        },
        {
          $set: {
            sentToEmployee: false,
            employee: null,
            assignedAt: null,
            status: "nouvelle",
          },
        },
        {
          new: true,
        }
      );

      if (!task) {
        return NextResponse.json(
          {
            success: false,
            message: "Impossible de retourner cette tâche",
          },
          { status: 409 }
        );
      }

      return NextResponse.json({
        success: true,
        message: "Tâche retournée à la secrétaire avec succès",
        task,
      });
    }

    // ==========================================
    // ACTION : Prendre une tâche
    // ==========================================

    if (action !== "take") {
      return NextResponse.json(
        {
          success: false,
          message: "Action invalide",
        },
        { status: 400 }
      );
    }

    if (existingTask.employee) {
      return NextResponse.json(
        {
          success: false,
          message: "Cette tâche est déjà prise",
        },
        { status: 409 }
      );
    }

    if (
      existingTask.status !== "nouvelle" &&
      existingTask.status !== "en_attente"
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Cette tâche ne peut pas être prise car son statut est : " +
            existingTask.status,
        },
        { status: 400 }
      );
    }

    const task = await Task.findOneAndUpdate(
      {
        _id: id,
        employee: null,
        sentToEmployee: true,
        status: {
          $in: ["nouvelle", "en_attente"],
        },
      },
      {
        $set: {
          employee: user.id,
          status: "en_cours",
          assignedAt: new Date(),
        },
      },
      {
        new: true,
      }
    );

    if (!task) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Cette tâche vient probablement d'être prise par un autre employé.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Tâche prise avec succès",
      task: {
        _id: task._id,
        employee: task.employee,
        status: task.status,
        assignedAt: task.assignedAt,
      },
    });

  } catch (error) {
    console.error("ERREUR TASK:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Erreur serveur",
        error:
          error instanceof Error
            ? error.message
            : "Erreur inconnue",
      },
      { status: 500 }
    );
  }
}
