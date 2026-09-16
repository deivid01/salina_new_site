export const STORES = [
  {
    name: 'América',
    address: 'Av. José Antônio Marrone, 464 - Jardim América, Ibitinga/SP',
    coordinates: '-21.7679904,-48.8280121',
    hours: 'Seg-Sáb: 07:30 às 21h',
    whatsapp: '(16) 3352-7474',
  },
  {
    name: 'Perimetral',
    address: 'Av. Wilson Pinheiro, 327 - Terras de São Joaquim II, Ibitinga/SP',
    coordinates: '-21.7456271,-48.8201373',
    hours: 'Seg-Sáb: 07:30 às 21h',
    whatsapp: '(16) 3352-7474',
  },
  {
    name: 'Boraceia',
    address: 'Rua José Nunes do Amaral, 463 - Centro, Boraceia/SP',
    coordinates: '-22.1959293,-48.7771251',
    hours: 'Seg-Sáb: 07:30 às 21h',
    whatsapp: undefined,
  },
  {
    name: 'Borborema',
    address: 'Av. Nicolau Pizzolante, 614 - Centro, Borborema/SP',
    coordinates: '-21.6222904,-49.0785022',
    hours: 'Dom: 07:30 às 14h',
    whatsapp: undefined,
  },
].map((store) => ({
  ...store,
  label: `Loja ${store.name}`,
  phone: '(16) 3352-7474',
  openingHours: 'Segunda à Sábado: 07:30 às 21h | Domingo: 07:30 às 14h',
  map: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(store.address)}`,
  // Verified Google Maps locations avoid ambiguous address searches between nearby stores.
  embed: `https://www.google.com/maps?q=${encodeURIComponent(store.coordinates)}&z=16&output=embed`,
}));
