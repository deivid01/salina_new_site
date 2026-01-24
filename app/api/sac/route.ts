import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";

export async function POST(req: NextRequest) {
    try {
        const form = await req.formData();
        const nome = String(form.get("nome") || "");
        const email = String(form.get("email") || "");
        const telefone = String(form.get("telefone") || "");
        const assunto = String(form.get("assunto") || "");
        const mensagem = String(form.get("mensagem") || "");

        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT || 587),
            secure: false,
            auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        });

        await transporter.sendMail({
            from: `Site Salina <${process.env.SMTP_USER}>`,
            to: process.env.SAC_EMAIL,
            subject: `SAC - ${assunto}`,
            replyTo: email,
            text: `Nome: ${nome}\nE-mail: ${email}\nTelefone: ${telefone}\nAssunto: ${assunto}\n\nMensagem:\n${mensagem}`,
        });

        return NextResponse.json({ ok: true });
    } catch (e) {
        console.error(e);
        return NextResponse.json({ ok: false }, { status: 500 });
    }
}
