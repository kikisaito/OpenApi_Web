import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function getId(params: Promise<{ ID: string }> | { ID: string }) {
  const resolvedParams = await params;
  return resolvedParams.ID;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ ID: string }> }
) {
  try {
    const id = await getId(params);
    console.log("--> Buscando ID:", id);

    const order = await prisma.order.findUnique({ where: { id } });

    if (!order) {
      return NextResponse.json({
        code: "ORDER_NOT_FOUND",
        message: "No se encontró el pedido con el identificador proporcionado.",
        details: { resource: "orders", orderId: id }
      }, { status: 404 });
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

    const currentOrder = await prisma.order.findUnique({ where: { id } });

    if (!currentOrder) {
      return NextResponse.json({
        code: "ORDER_NOT_FOUND",
        message: "No se encontró el pedido para actualizar.",
        details: { resource: "orders", orderId: id }
      }, { status: 404 });
    }

    if (currentOrder.status === 'shipped') {
      return NextResponse.json({
        code: "ORDER_ALREADY_SHIPPED",
        message: "No se puede editar el pedido porque ya ha sido marcado como 'enviada'.",
        details: {
          resource: "orders",
          orderId: id,
          currentStatus: "shipped",
          violation: "Los pedidos enviados son de solo lectura"
        }
      }, { status: 422 });
    }

    const allowedStatuses = ["pending", "shipped", "delivered", "cancelled"];
    if (body.status && !allowedStatuses.includes(body.status)) {
       return NextResponse.json({
        code: "INVALID_STATUS",
        message: "Estado inválido.",
        details: { allowed: allowedStatuses }
      }, { status: 400 });
    }

    const updatedOrder = await prisma.order.update({
      where: { id },
      data: { status: body.status ?? currentOrder.status },
    });

    return NextResponse.json(updatedOrder, { status: 200 });

  } catch (error) {
    return NextResponse.json({ message: "Error al actualizar" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ ID: string }> }
) {
  try {
    const id = await getId(params);
    await prisma.order.delete({ where: { id } });
    
    return new NextResponse(null, { status: 204 });
  } catch (error: any) {
    if (error.code === 'P2025') {
        return NextResponse.json({
            code: "ORDER_NOT_FOUND",
            message: "Orden no encontrada para eliminar",
            details: { resource: "orders", orderId: await getId(params) }
          }, { status: 404 });
    }
    return NextResponse.json({ message: "Error al eliminar" }, { status: 500 });
  }
}