import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
async function getId(params: Promise<{ ID: string }> | { ID: string }) {
  const resolvedParams = await params;
  return resolvedParams.ID; 
}

// Endpoint: GET /api/orders/{id}
export async function GET(
  request: Request,
  { params }: { params: Promise<{ ID: string }> }
) {
  try {
    const id = await getId(params);
    console.log("--> Buscando ID:", id);

    const order = await prisma.order.findUnique({
      where: { id: id },
    });

    if (!order) {
      return NextResponse.json(
        { code: "NOT_FOUND", message: "Orden no encontrada" },
        { status: 404 }
      );
    }

    return NextResponse.json(order, { status: 200 });
  } catch (error) {
    console.error("--> ERROR CRÍTICO EN GET:", error);
    return NextResponse.json({ message: "Error interno" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ ID: string }> }
) {
  try {
    const id = await getId(params);
    const body = await request.json();

    const allowedStatuses = ["pending", "shipped", "delivered", "cancelled"];
    if (!body.status || !allowedStatuses.includes(body.status)) {
       return NextResponse.json(
        { code: "INVALID_STATUS", message: "Estado inválido. Use: pending, shipped, etc." },
        { status: 400 }
      );
    }

    const updatedOrder = await prisma.order.update({
      where: { id: id },
      data: {
        status: body.status,
      },
    });

    return NextResponse.json(updatedOrder, { status: 200 });

  } catch (error: any) {
    // Prisma no encontró el ID para actualizar
    if (error.code === 'P2025') {
        return NextResponse.json(
            { code: "NOT_FOUND", message: "No se puede actualizar, orden no encontrada" },
            { status: 404 }
          );
    }
    return NextResponse.json({ message: "Error al actualizar" }, { status: 500 });
  }
}

// Endpoint: DELETE /api/orders/{id}
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ ID: string }> }
) {
  try {
    const id = await getId(params);

    await prisma.order.delete({
      where: { id: id },
    });
    return new NextResponse(null, { status: 204 });

  } catch (error: any) {
    if (error.code === 'P2025') {
        return NextResponse.json(
            { code: "NOT_FOUND", message: "Orden no encontrada para eliminar" },
            { status: 404 }
          );
    }
    return NextResponse.json({ message: "Error al eliminar" }, { status: 500 });
  }
}