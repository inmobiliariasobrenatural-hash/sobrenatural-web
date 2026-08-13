// Propiedades destacadas (datos tomados del sitio actual de Sobrenatural)
export const properties = [
  {
    id: 1,
    price: '$790.000.000',
    currency: 'COP',
    tag: 'En venta',
    tagClass: '',
    title: 'Apartamento frente al mar',
    zone: 'Playa Salguero, Santa Marta',
    image: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=900&q=60',
    specs: [
      { value: '2', label: 'alc.' },
      { value: '2', label: 'baños' },
      { value: '87', label: 'm²' },
      { value: 'Vista', label: 'mar' }
    ]
  },
  {
    id: 2,
    price: '$4.500.000.000',
    currency: 'COP',
    tag: 'Exclusivo',
    tagClass: '',
    title: 'Penthouse de lujo con terraza',
    zone: 'Pozos Colorados, Santa Marta',
    image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=900&q=60',
    specs: [
      { value: '4', label: 'alc.' },
      { value: '5', label: 'baños' },
      { value: '343', label: 'm²' },
      { value: 'Jacuzzi', label: '' }
    ]
  },
  {
    id: 3,
    price: '$9.000.000',
    currency: 'COP / mes',
    tag: 'Arriendo',
    tagClass: 'rent',
    title: 'Local comercial en Mercado',
    zone: 'Centro histórico, Santa Marta',
    image: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=900&q=60',
    specs: [
      { value: '120', label: 'm²' },
      { value: '2', label: 'baños' },
      { value: 'Alto', label: 'tráfico' }
    ]
  },
  {
    id: 4,
    price: '$2.000.000',
    currency: 'COP / mes',
    tag: 'Arriendo',
    tagClass: 'rent',
    title: 'Apartamento iluminado con balcón',
    zone: 'Bellavista, Santa Marta',
    image: 'https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=900&q=60',
    specs: [
      { value: '1', label: 'alc.' },
      { value: '1', label: 'baño' },
      { value: '66', label: 'm²' },
      { value: 'Amoblado', label: '' }
    ]
  },
  {
    id: 5,
    price: '$650.000.000',
    currency: 'COP',
    tag: 'En venta',
    tagClass: '',
    title: 'Casa moderna con patio',
    zone: 'Bavaria, Santa Marta',
    image: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=900&q=60',
    specs: [
      { value: '3', label: 'alc.' },
      { value: '3', label: 'baños' },
      { value: '160', label: 'm²' },
      { value: 'Garaje', label: '' }
    ]
  },
  {
    id: 6,
    price: '$1.600.000',
    currency: 'COP / mes',
    tag: 'Arriendo',
    tagClass: 'rent',
    title: 'Casa en la montaña',
    zone: 'Minca, Santa Marta',
    image: 'https://images.unsplash.com/photo-1464146072230-91cabc968266?auto=format&fit=crop&w=900&q=60',
    specs: [
      { value: '2', label: 'alc.' },
      { value: '1', label: 'baño' },
      { value: '60', label: 'm²' },
      { value: 'Vista', label: 'Sierra' }
    ]
  },
  {
    id: 7,
    price: '$420.000.000',
    currency: 'COP',
    tag: 'En venta',
    tagClass: '',
    title: 'Casa familiar con jardín',
    zone: 'Miracampestre, Santa Marta',
    image: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=900&q=60',
    specs: [
      { value: '4', label: 'alc.' },
      { value: '3', label: 'baños' },
      { value: '156', label: 'm²' },
      { value: 'Conjunto', label: '' }
    ]
  },
  {
    id: 8,
    price: '$1.180.000.000',
    currency: 'COP',
    tag: 'Vendido',
    tagClass: 'sold',
    title: 'Casa campestre con piscina',
    zone: 'Bello Horizonte, Santa Marta',
    image: 'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=900&q=60',
    specs: [
      { value: '5', label: 'alc.' },
      { value: '4', label: 'baños' },
      { value: '280', label: 'm²' },
      { value: 'Piscina', label: '' }
    ]
  }
]

// Categorías basadas en el inventario REAL de Grupo Sobrenatural Inmobiliaria
// Conteo actualizado: 333 inmuebles Wasi + 14 propiedades propias
export const browseCategories = [
  {
    title: 'Apartamentos',
    count: '+212 propiedades',
    page: 'buy',
    image: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=900&q=60',
  },
  {
    title: 'Casas',
    count: '+56 propiedades',
    page: 'buy',
    image: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=900&q=60',
  },
  {
    title: 'En Arriendo',
    count: '+24 disponibles',
    page: 'rent',
    image: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=60',
  },
  {
    title: 'Penthouses & Lujo',
    count: '9 exclusivos',
    page: 'buy',
    image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=900&q=60',
  },
  {
    title: 'Apartaestudios',
    count: '+35 disponibles',
    page: 'buy',
    image: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=60',
  },
  {
    title: 'Fincas y Cabañas',
    count: '17 propiedades',
    page: 'buy',
    image: 'https://images.unsplash.com/photo-1464146072230-91cabc968266?auto=format&fit=crop&w=900&q=60',
  },
  {
    title: 'Lotes y Terrenos',
    count: '11 disponibles',
    page: 'buy',
    image: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=60',
  },
  {
    title: 'Locales y Oficinas',
    count: '6 propiedades',
    page: 'buy',
    image: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=900&q=60',
  },
]
