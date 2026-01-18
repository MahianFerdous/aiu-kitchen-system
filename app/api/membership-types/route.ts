import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const membershipTypes = await prisma.membershipType.findMany({
      orderBy: { type_fee: "asc" },
    });

    return NextResponse.json(membershipTypes);
  } catch (error) {
    console.error("Error fetching membership types:", error);
    return NextResponse.json(
      { error: "Failed to fetch membership types" },
      { status: 500 }
    );
  }
}
