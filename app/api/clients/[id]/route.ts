
import { NextRequest, NextResponse } from "next/server";

import dbConnect from "@/lib/mongodb";
import Client from "@/models/Client";
import Task from "@/models/Task";

type Params = Promise<{
  id: string;
}>;

// تعديل زبون
export async function PUT(
  request: NextRequest,
  { params }: { params: Params }
) {
  try {
    await dbConnect();

    const { id } = await params;

    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "معرف الزبون غير صالح",
        },
        { status: 400 }
      );
    }

    const body = await request.json();

    // منع تعديل المعرفات والحقول الإدارية مباشرة
    delete body._id;
    delete body.createdAt;
    delete body.updatedAt;

    const client = await Client.findByIdAndUpdate(
      id,
      { $set: body },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!client) {
      return NextResponse.json(
        {
          success: false,
          message: "الزبون غير موجود",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      client,
      message: "تم تعديل الزبون بنجاح",
    });

  } catch (error) {
    console.error("UPDATE CLIENT ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "حدث خطأ أثناء تعديل الزبون",
      },
      { status: 500 }
    );
  }
}

// حذف منطقي للزبون
export async function DELETE(
  request: NextRequest,
  { params }: { params: Params }
) {
  try {
    await dbConnect();

    const { id } = await params;

    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "معرف الزبون غير صالح",
        },
        { status: 400 }
      );
    }

    const client = await Client.findById(id);

    if (!client) {
      return NextResponse.json(
        {
          success: false,
          message: "الزبون غير موجود",
        },
        { status: 404 }
      );
    }

    if (!client.isActive) {
      return NextResponse.json({
        success: true,
        message: "الزبون غير نشط مسبقاً",
      });
    }

    // التحقق من وجود عمل قيد التنفيذ أو مكتمل
    const existingTask = await Task.findOne({
      client: id,
      status: {
        $in: ["terminee", "en_cours"],
      },
    });

    if (existingTask) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Impossible de supprimer ce client car il possède un travail en cours ou terminé.",
        },
        { status: 400 }
      );
    }

    // الحذف المنطقي بدلاً من الحذف النهائي
    client.isActive = false;

    await client.save();

    return NextResponse.json({
      success: true,
      message: "تم إلغاء تفعيل الزبون بنجاح",
    });

  } catch (error) {
    console.error("DELETE CLIENT ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "حدث خطأ أثناء حذف الزبون",
      },
      { status: 500 }
    );
  }
}
