import { NextRequest, NextResponse } from "next/server";
import { readFile, writeFile, mkdir } from "fs/promises";
import path from "path";

const DATA_PATH = path.join(process.cwd(), "data", "campanha.json");

type CampanhaItem = {
    id: string;
    titulo: string;
    imagem: string;
    hidden: boolean;
};

type CampanhaData = {
    titulo: string;
    subtitulo: string;
    descricao: string;
    ativa: boolean;
    campanhas: CampanhaItem[];
};

const DEFAULT_DATA = {
    titulo: "Confira Nossa Campanha",
    subtitulo: "Campanha Especial",
    descricao:
        "Participe da nossa campanha especial e aproveite ofertas exclusivas para você e sua família. Mais economia, qualidade e benefícios para tornar suas compras ainda melhores.",
    ativa: true,
    campanhas: [
        {
            id: "campanha-1",
            titulo: "Campanha 1",
            imagem: "/imgs/banner-slide3.jpg",
            hidden: false,
        },
        {
            id: "campanha-2",
            titulo: "Campanha 2",
            imagem: "/imgs/banner-slide2.jpg",
            hidden: false,
        },
    ],
};

function normalizeCampanhaData(raw: any): CampanhaData {
    const campanhasFromLegacy: CampanhaItem[] = [];

    if (typeof raw?.imagem1 === "string" && raw.imagem1.trim()) {
        campanhasFromLegacy.push({
            id: "campanha-1",
            titulo: "Campanha 1",
            imagem: raw.imagem1,
            hidden: false,
        });
    }

    if (typeof raw?.imagem2 === "string" && raw.imagem2.trim()) {
        campanhasFromLegacy.push({
            id: "campanha-2",
            titulo: "Campanha 2",
            imagem: raw.imagem2,
            hidden: false,
        });
    }

    const campanhas = Array.isArray(raw?.campanhas)
        ? raw.campanhas
            .filter((item: any) => item && typeof item === "object")
            .map((item: any, index: number) => ({
                id:
                    typeof item.id === "string" && item.id.trim()
                        ? item.id
                        : `campanha-${index + 1}`,
                titulo:
                    typeof item.titulo === "string" && item.titulo.trim()
                        ? item.titulo
                        : `Campanha ${index + 1}`,
                imagem:
                    typeof item.imagem === "string" && item.imagem.trim()
                        ? item.imagem
                        : "/imgs/banner-slide3.jpg",
                hidden: Boolean(item.hidden),
            }))
        : campanhasFromLegacy;

    return {
        titulo:
            typeof raw?.titulo === "string" && raw.titulo.trim()
                ? raw.titulo
                : DEFAULT_DATA.titulo,
        subtitulo:
            typeof raw?.subtitulo === "string" && raw.subtitulo.trim()
                ? raw.subtitulo
                : DEFAULT_DATA.subtitulo,
        descricao:
            typeof raw?.descricao === "string" && raw.descricao.trim()
                ? raw.descricao
                : DEFAULT_DATA.descricao,
        ativa: typeof raw?.ativa === "boolean" ? raw.ativa : DEFAULT_DATA.ativa,
        campanhas: campanhas.length ? campanhas : DEFAULT_DATA.campanhas,
    };
}

function createImageFileName(originalName: string) {
    const ext = originalName.split(".").pop() || "jpg";
    return `campanha-${Date.now()}-${Math.floor(Math.random() * 10000)}.${ext}`;
}

async function readCampanhaData() {
    try {
        const raw = await readFile(DATA_PATH, "utf-8");
        return normalizeCampanhaData(JSON.parse(raw));
    } catch {
        return { ...DEFAULT_DATA };
    }
}

export async function GET() {
    const data = await readCampanhaData();
    return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
    try {
        const form = await req.formData();
        const action = String(form.get("action") || "update-meta");
        const data = await readCampanhaData();
        const imgsDir = path.join(process.cwd(), "public", "imgs");

        if (action === "update-meta") {
            if (form.has("titulo")) data.titulo = String(form.get("titulo"));
            if (form.has("subtitulo")) data.subtitulo = String(form.get("subtitulo"));
            if (form.has("descricao")) data.descricao = String(form.get("descricao"));
            if (form.has("ativa")) data.ativa = form.get("ativa") === "true";
        }

        if (action === "create-item") {
            const titulo = String(form.get("itemTitulo") || "").trim();
            const imagem = form.get("imagem") as File | null;

            if (!titulo) {
                return NextResponse.json({ error: "Informe o título da campanha." }, { status: 400 });
            }

            if (!imagem || imagem.size === 0) {
                return NextResponse.json({ error: "Selecione uma imagem da campanha." }, { status: 400 });
            }

            const fileName = createImageFileName(imagem.name);
            await writeFile(
                path.join(imgsDir, fileName),
                Buffer.from(await imagem.arrayBuffer())
            );

            data.campanhas.push({
                id: `camp-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
                titulo,
                imagem: `/imgs/${fileName}`,
                hidden: false,
            });
        }

        if (action === "update-item") {
            const itemId = String(form.get("itemId") || "");
            const item = data.campanhas.find((campanha) => campanha.id === itemId);

            if (!item) {
                return NextResponse.json({ error: "Campanha não encontrada." }, { status: 404 });
            }

            if (form.has("itemTitulo")) {
                const novoTitulo = String(form.get("itemTitulo") || "").trim();
                if (!novoTitulo) {
                    return NextResponse.json({ error: "O título da campanha não pode ser vazio." }, { status: 400 });
                }
                item.titulo = novoTitulo;
            }

            if (form.has("hidden")) {
                item.hidden = form.get("hidden") === "true";
            }

            const imagem = form.get("imagem") as File | null;
            if (imagem && imagem.size > 0) {
                const fileName = createImageFileName(imagem.name);
                await writeFile(
                    path.join(imgsDir, fileName),
                    Buffer.from(await imagem.arrayBuffer())
                );
                item.imagem = `/imgs/${fileName}`;
            }
        }

        if (action === "delete-item") {
            const itemId = String(form.get("itemId") || "");
            const item = data.campanhas.find((campanha) => campanha.id === itemId);

            if (!item) {
                return NextResponse.json({ error: "Campanha não encontrada." }, { status: 404 });
            }

            item.hidden = true;
        }

        await mkdir(path.join(process.cwd(), "data"), { recursive: true });
        await writeFile(DATA_PATH, JSON.stringify(data, null, 2));

        return NextResponse.json({ ok: true, data });
    } catch (e) {
        console.error(e);
        return NextResponse.json({ error: "Erro ao salvar dados" }, { status: 500 });
    }
}
