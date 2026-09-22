export const STORE_HOURS = {
  ibitinga: 'Segunda a sábado: 07h30 às 21h',
  outras: 'Segunda a sábado: 07h30 às 20h',
  domingo: 'Domingo: 07h30 às 14h',
};

export const STORES = [
  {
    name: 'América',
    address: 'Av. José Antônio Marrone, 464 - Jardim América, Ibitinga/SP',
    coordinates: '-21.7679904,-48.8280121',
    whatsapp: '(16) 3352-7474',
  },
  {
    name: 'Perimetral',
    address: 'Av. Wilson Pinheiro, 327 - Terras de São Joaquim II, Ibitinga/SP',
    coordinates: '-21.7456271,-48.8201373',
    whatsapp: '(16) 3352-7474',
  },
  {
    name: 'Boraceia',
    address: 'Rua José Nunes do Amaral, 463 - Centro, Boraceia/SP',
    coordinates: '-22.1959293,-48.7771251',
    whatsapp: undefined,
  },
  {
    name: 'Borborema',
    address: 'Av. Nicolau Pizzolante, 614 - Centro, Borborema/SP',
    coordinates: '-21.6222904,-49.0785022',
    whatsapp: undefined,
  },
].map((store) => ({
  ...store,
  label: `Loja ${store.name}`,
  phone: '(16) 3352-7474',
  hours: store.address.includes('Ibitinga/SP') ? STORE_HOURS.ibitinga : STORE_HOURS.outras,
  openingHours: `${store.address.includes('Ibitinga/SP') ? STORE_HOURS.ibitinga : STORE_HOURS.outras} | ${STORE_HOURS.domingo}`,
  map: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(store.address)}`,
  // Verified Google Maps locations avoid ambiguous address searches between nearby stores.
  embed: `https://www.google.com/maps?q=${encodeURIComponent(store.coordinates)}&z=16&output=embed`,
}));
