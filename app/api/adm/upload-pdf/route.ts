import { NextRequest, NextResponse } from "next/server";
import { writeFile } from "fs/promises";
import path from "path";

const MAX_SIZE_MB = 30;

export async function POST(req: NextRequest) {
    try {
        const form = await req.formData();
        const file = form.get("pdf") as File | null;

        if (!file) {
            return NextResponse.json({ error: "Nenhum arquivo enviado" }, { status: 400 });
        }

        if (file.type !== "application/pdf") {
            return NextResponse.json({ error: "O arquivo deve ser um PDF" }, { status: 400 });
        }

        if (file.size > MAX_SIZE_MB * 1024 * 1024) {
            return NextResponse.json(
                { error: `O arquivo excede o limite de ${MAX_SIZE_MB}MB` },
                { status: 400 }
            );
        }

        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);
        const filePath = path.join(process.cwd(), "public", "jornal-semanal.pdf");

        await writeFile(filePath, buffer);

        return NextResponse.json({ ok: true, path: "/jornal-semanal.pdf" });
    } catch (e) {
        console.error(e);
        return NextResponse.json({ error: "Erro ao salvar arquivo" }, { status: 500 });
    }
}
