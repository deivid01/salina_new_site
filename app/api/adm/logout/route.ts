import { NextResponse } from "next/server";

export async function POST() {
    const response = NextResponse.json({ ok: true });
    response.cookies.delete("adm_token");
    response.cookies.delete("adm_user");
    return response;
}
