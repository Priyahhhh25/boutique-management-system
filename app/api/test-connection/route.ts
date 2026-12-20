
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET() {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json({
        success: false,
        message: "Supabase environment variables are missing.",
      }, { status: 500 });
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const { error } = await supabase
      .from("clients")
      .select("id")
      .limit(1);

    if (error) {
      return NextResponse.json({
        success: false,
        message: error.message,
        code: error.code,
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: "Supabase connection successful!",
      table: "clients",
    });
  } catch {
    return NextResponse.json({
      success: false,
      message: "Unable to connect to Supabase.",
    }, { status: 500 });
  }
}
