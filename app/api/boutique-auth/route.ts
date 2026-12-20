
import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { timingSafeEqual } from "crypto";

function safeCompare(a: string, b: string) {
  const first = Buffer.from(a);
  const second = Buffer.from(b);

  return (
    first.length === second.length &&
    timingSafeEqual(first, second)
  );
}

function getSupabaseClient(
  request: NextRequest,
  response: NextResponse
) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Supabase environment variables are missing.");
  }

  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });
}

export async function GET(request: NextRequest) {
  const response = NextResponse.json({ authenticated: false });

  try {
    const supabase = getSupabaseClient(request, response);
    const { data, error } = await supabase.auth.getUser();

    if (error) {
      return response;
    }

    return NextResponse.json(
      { authenticated: Boolean(data.user) },
      { headers: response.headers }
    );
  } catch {
    return NextResponse.json(
      {
        authenticated: false,
        error: "Unable to verify Supabase session.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const response = NextResponse.json({ success: false });

    const supabase = getSupabaseClient(request, response);

    if (body.action === "logout") {
      const { error } = await supabase.auth.signOut();

      if (error) {
        return NextResponse.json(
          { success: false, error: error.message },
          { status: 500 }
        );
      }

      return NextResponse.json(
        { success: true },
        { headers: response.headers }
      );
    }

    const enteredPassword = body.password;
    const savedPassword = process.env.BOUTIQUE_PASSWORD;
    const ownerEmail = process.env.SUPABASE_AUTH_EMAIL;

    if (!savedPassword || !ownerEmail) {
      return NextResponse.json(
        {
          success: false,
          error: "Boutique authentication is not configured.",
        },
        { status: 500 }
      );
    }

    if (
      typeof enteredPassword !== "string" ||
      !safeCompare(enteredPassword, savedPassword)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Incorrect password. Please try again.",
        },
        { status: 401 }
      );
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: ownerEmail,
      password: enteredPassword,
    });

    if (error || !data.user) {
      return NextResponse.json(
        {
          success: false,
          error: "Supabase login failed. Check the owner account credentials.",
        },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { success: true },
      { headers: response.headers }
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Unable to complete login. Please try again.",
      },
      { status: 500 }
    );
  }
}
