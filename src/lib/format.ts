export const money = (value: number) =>
  `$${Number(value).toLocaleString('es-ES', { maximumFractionDigits: 2 })}`;

export const parseAmount = (raw: string) => Number(raw.replace(',', '.'));

export const todayISO = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
};
