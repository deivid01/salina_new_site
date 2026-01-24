import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";

export async function POST(req: NextRequest) {
    try {
        const form = await req.formData();
        const nome = String(form.get("nome") || "");
        const email = String(form.get("email") || "");
        const telefone = String(form.get("telefone") || "");
        const loja = String(form.get("loja") || "");
        const setor = String(form.get("setor") || "");
        const escolaridade = String(form.get("escolaridade") || "");
        const nascimento = String(form.get("nascimento") || "");
        const primeiroEmprego = String(form.get("primeiroEmprego") || "");
        const pcd = String(form.get("pcd") || "");
        const sobre = String(form.get("sobre") || "");
        const termos = String(form.get("termos") || "");
        const autorizacaoDados = String(form.get("autorizacaoDados") || "");
        const curriculo = form.get("curriculo") as File | null;

        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT || 587),
            secure: false,
            auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        });

        const attachments = [] as any[];
        if (curriculo) {
            const arrayBuffer = await curriculo.arrayBuffer();
            attachments.push({ filename: curriculo.name, content: Buffer.from(arrayBuffer) });
        }

        await transporter.sendMail({
            from: `Site Salina <${process.env.SMTP_USER}>`,
            to: process.env.RH_EMAIL,
            subject: `Trabalhe Conosco - ${nome}`,
            text: `Nome: ${nome}\nE-mail: ${email}\nTelefone: ${telefone}\nNascimento: ${nascimento}\nLoja: ${loja}\nSetor: ${setor}\nEscolaridade: ${escolaridade}\nPrimeiro Emprego: ${primeiroEmprego}\nPCD: ${pcd}\nTermos: ${termos}\nAutorização: ${autorizacaoDados}\n\nSobre:\n${sobre}`,
            attachments,
        });

        return NextResponse.json({ ok: true });
    } catch (e) {
        console.error(e);
        return NextResponse.json({ ok: false }, { status: 500 });
    }
}
