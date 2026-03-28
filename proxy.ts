import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const JWT_SECRET = new TextEncoder().encode(
    process.env.JWT_SECRET || "CHANGE_ME"
);

export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;

    const isDashboard = pathname.startsWith("/adm/dashboard");
    const isProtectedApi =
        pathname.startsWith("/api/adm/upload-pdf") ||
        pathname.startsWith("/api/adm/campanha");

    if (isDashboard || isProtectedApi) {
        const token = request.cookies.get("adm_token")?.value;

        if (!token) {
            if (isProtectedApi) {
                return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
            }
            return NextResponse.redirect(new URL("/adm", request.url));
        }

        try {
            await jwtVerify(token, JWT_SECRET);
        } catch {
            if (isProtectedApi) {
                return NextResponse.json({ error: "Token inválido" }, { status: 401 });
            }
            return NextResponse.redirect(new URL("/adm", request.url));
        }
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/adm/dashboard/:path*", "/api/adm/:path*"],
};
