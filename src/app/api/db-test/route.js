
import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const database = await db();

    const [version] = await database.query(
      "SELECT VERSION() AS version, DATABASE() AS database_name"
    );

    const [blog] = await database.query(
      "SELECT COUNT(*) AS total FROM blog"
    );

    const [seo] = await database.query(
      "SELECT COUNT(*) AS total FROM seo_management"
    );

    return NextResponse.json({
      success: true,
      connection: version[0],
      tables: {
        blog: blog[0].total,
        seo_management: seo[0].total,
      },
    });
  } catch (error) {
    console.error("DB TEST ERROR:", error);

    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
