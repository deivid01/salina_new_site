export function getOfertasPeriodo() {
    const today = new Date();
    const day = today.getDay(); // 0 Dom, 5 Sex
    const diffToLastFriday = day >= 5 ? day - 5 : day + 2;
    const friday = new Date(today);
    friday.setDate(today.getDate() - diffToLastFriday);

    const thursday = new Date(friday);
    thursday.setDate(friday.getDate() + 6);

    const format = (d: Date) => d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
    return { inicioSexta: format(friday), fimQuinta: format(thursday) };
}
