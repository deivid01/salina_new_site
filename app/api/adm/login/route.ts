import { NextRequest, NextResponse } from "next/server";
import { SignJWT } from "jose";
import { createHash } from "crypto";

const JWT_SECRET = new TextEncoder().encode(
    process.env.JWT_SECRET || "CHANGE_ME"
);

const PASSWORD_HASH = createHash("sha256").update("CHANGE_ME").digest("hex");
const USERS = ["AdminExample1", "AdminExample2", "AdminExample3"];

export async function POST(req: NextRequest) {
    try {
        const { username, password } = await req.json();

        if (!USERS.includes(username)) {
            return NextResponse.json({ error: "Usuário inválido" }, { status: 401 });
        }

        const inputHash = createHash("sha256").update(String(password)).digest("hex");
        if (inputHash !== PASSWORD_HASH) {
            return NextResponse.json({ error: "Senha incorreta" }, { status: 401 });
        }

        const token = await new SignJWT({ username })
            .setProtectedHeader({ alg: "HS256" })
            .setIssuedAt()
            .setExpirationTime("8h")
            .sign(JWT_SECRET);

        const response = NextResponse.json({ ok: true, username });

        response.cookies.set("adm_token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            maxAge: 60 * 60 * 8,
            path: "/",
        });

        response.cookies.set("adm_user", username, {
            httpOnly: false,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            maxAge: 60 * 60 * 8,
            path: "/",
        });

        return response;
    } catch {
        return NextResponse.json({ error: "Erro interno" }, { status: 500 });
    }
}
