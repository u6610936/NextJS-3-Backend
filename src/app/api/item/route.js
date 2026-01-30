import { NextResponse } from "next/server";
import { getClientPromise } from "@/lib/mongodb";
import corsHeaders from "@/lib/cors";

// CORS preflight
export async function OPTIONS() {
  return NextResponse.json({}, { status: 200, headers: corsHeaders });
}

/**
 * GET /api/item?page=1&limit=5
 * returns: { page, limit, total, totalPages, items }
 */
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);

    const page = Math.max(parseInt(searchParams.get("page") || "1", 10), 1);
    const limit = Math.min(
      Math.max(parseInt(searchParams.get("limit") || "5", 10), 1),
      50
    );
    const skip = (page - 1) * limit;

    const client = await getClientPromise();
    const db = client.db("wad-01-nextjs-3"); // ✅ ใช้ DB ของคุณ
    const col = db.collection("item");

    // ดึงข้อมูลหน้า
    const items = await col
      .find({})
      .sort({ _id: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();

    // นับทั้งหมด
    const total = await col.countDocuments({});

    return NextResponse.json(
      {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        items,
      },
      { status: 200, headers: corsHeaders }
    );
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500, headers: corsHeaders }
    );
  }
}

/**
 * POST /api/item
 * body: { itemName, itemCategory, itemPrice, status }
 */
export async function POST(req) {
  try {
    const data = await req.json();

    const itemName = String(data.itemName ?? "").trim();
    const itemCategory = String(data.itemCategory ?? "").trim();
    const itemPrice = Number(data.itemPrice);
    const status = String(data.status ?? "ACTIVE").trim();

    if (!itemName || !itemCategory || Number.isNaN(itemPrice)) {
      return NextResponse.json(
        { message: "Missing mandatory data" },
        { status: 400, headers: corsHeaders }
      );
    }

    const client = await getClientPromise();
    const db = client.db("wad-01-nextjs-3");
    const col = db.collection("item");

    const result = await col.insertOne({
      itemName,
      itemCategory,
      itemPrice,
      status,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    return NextResponse.json(
      { id: result.insertedId },
      { status: 200, headers: corsHeaders }
    );
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500, headers: corsHeaders }
    );
  }
}