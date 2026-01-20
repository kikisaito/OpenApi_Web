import { NextRequest, NextResponse } from "next/server";

// ✅ CORRECCIÓN: Agregamos las llaves { }
import { prisma } from "../../lib/prisma"; 
import { CreateOrderDTO, ApiError } from "../../types/orders";

export async function GET(req: NextRequest) {
    const { searchParams } = req.nextUrl;
    const customerId = searchParams.get("customerId");
    const status = searchParams.get("status");

    const whereClause: any = {};
    if (customerId) whereClause.customerId = customerId;
    if (status) whereClause.status = status;

    try {
        const orders = await prisma.order.findMany({
            where: whereClause,
        });

        return NextResponse.json({ 
            data: orders, 
            meta: { count: orders.length } 
        }, { status: 200 });

    } catch (error) {
        return NextResponse.json({ code: "INTERNAL_ERROR", message: "Error BD" }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body: CreateOrderDTO = await req.json();

        if (!body.totalAmount || body.totalAmount <= 0) {
            const error: ApiError = {
                code: "INVALID_ORDER_AMOUNT",
                message: "El monto total del pedido debe ser mayor a 0.",
                details: { field: "totalAmount", rule: "totalAmount > 0" }
            };
            return NextResponse.json(error, { status: 422 });
        }

        // Ahora prisma ya no será undefined
        const newOrder = await prisma.order.create({
            data: {
                customerId: body.customerId,
                productsList: body.productsList as any,
                totalAmount: body.totalAmount,
                shippingAddress: body.shippingAddress,
                status: "pending" 
            }
        });

        return NextResponse.json(newOrder, { status: 201 });

    } catch (error: any) {
        console.error("🔴 ERROR REAL DE PRISMA:", error);
        return NextResponse.json({ 
            code: "BAD_REQUEST", 
            message: "Falló la creación", 
            details: error.message 
        }, { status: 400 });
    }
}