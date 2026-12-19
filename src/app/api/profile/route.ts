import { createAdminClient } from "@/lib/supabase/admin";
import { unauthorizedIfBadApiKey } from "@/lib/api-key";

export async function GET(request: Request) {
  const authFailure = unauthorizedIfBadApiKey(
    request,
    "SUPABASE_SERVICE_ROLE_KEY",
  );
  if (authFailure) return authFailure;

  const url = new URL(request.url);
  const phoneNumber = url.searchParams.get("phone_number");
  if (!phoneNumber || !/^\d+$/.test(phoneNumber)) {
    return new Response("Invalid phone_number", { status: 400 });
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("profiles")
    .select()
    .eq("phone_number", Number(phoneNumber))
    .maybeSingle();

  if (error) {
    return new Response(error.message, { status: 500 });
  }

  if (!data) {
    return new Response("Not found", { status: 404 });
  }

  return Response.json(data);
}
