import type { Product } from '../types/product'

// Starting catalogue. The shop and admin load these once, then keep their own
// copy in the browser (see store/shopStore.ts), so edits made in the admin win.
export const seedProducts: Product[] = [
  {
    id: 'p1',
    name: 'Saffron Garden — 3pc',
    category: 'Unstitched',
    price: 23500,
    stock: 3,
    salePrice: null,
    image:
      'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=1000&q=85',
    note: 'Hand-printed cotton',
    visible: true,
  },
  {
    id: 'p2',
    name: 'The Sunday Set',
    category: 'Stitched',
    price: 35800,
    stock: 7,
    salePrice: null,
    image:
      'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=1000&q=85',
    note: 'Made for slow mornings',
    visible: true,
  },
  {
    id: 'p3',
    name: 'Dewdrop Hoops',
    category: 'Jewellery',
    price: 12900,
    stock: 2,
    salePrice: null,
    image:
      'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1000&q=85',
    note: 'Hand-finished brass',
    visible: true,
  },
  {
    id: 'p4',
    name: 'Everyday Tote',
    category: 'Home accessories',
    price: 10600,
    stock: 5,
    salePrice: 8900,
    image:
      'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=1000&q=85',
    note: 'Woven by hand',
    visible: true,
  },
  {
    id: 'p5',
    name: 'Wildflower Edit — 2pc',
    category: 'Unstitched',
    price: 20200,
    stock: 12,
    salePrice: null,
    image:
      'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1000&q=85',
    note: 'A little colour, a lot of care',
    visible: true,
  },
  {
    id: 'p6',
    name: 'Solstice Pendant',
    category: 'Jewellery',
    price: 16200,
    stock: 4,
    salePrice: null,
    image:
      'https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=1000&q=85',
    note: 'Cast in recycled brass',
    visible: true,
  },
  {
    id: 'p7',
    name: 'Sunday Table Linen',
    category: 'Home accessories',
    price: 14600,
    stock: 1,
    salePrice: null,
    image:
      'https://images.unsplash.com/photo-1600210491369-e753d80a41f3?auto=format&fit=crop&w=1000&q=85',
    note: 'Soft, natural linen',
    visible: true,
  },
  {
    id: 'p8',
    name: 'Meadow Co-ord',
    category: 'Stitched',
    price: 31400,
    stock: 9,
    salePrice: null,
    image:
      'https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?auto=format&fit=crop&w=1000&q=85',
    note: 'Cut and sewn in small batches',
    visible: true,
  },
]

export const heroImage =
  'https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=1800&q=90'
