export function getOfertasPeriodo() {
    const today = new Date();
    const day = today.getDay(); // 0 Dom, 5 Sex, 4 Qui
    const diffToFriday = (5 - day + 7) % 7;
    const friday = new Date(today);
    friday.setDate(today.getDate() + diffToFriday);

    const diffToThursday = (4 - day + 7) % 7;
    const thursday = new Date(today);
    thursday.setDate(today.getDate() + diffToThursday + (diffToThursday === 0 && day > 4 ? 7 : 0));

    // Garantir que quinta é após a sexta encontrada
    if (thursday <= friday) {
        thursday.setDate(friday.getDate() + 6); // sexta -> quinta seguinte
    }

    const format = (d: Date) => d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
    return { inicioSexta: format(friday), fimQuinta: format(thursday) };
}
